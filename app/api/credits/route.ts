import { NextRequest, NextResponse } from "next/server";
import { findUserByEmail, findUserByLicenseKey } from "@/lib/sheets";
import { canonicalizeEmail } from "@/lib/email";

export async function GET(req: NextRequest) {
  try {
    const licenseKey = (
      req.nextUrl.searchParams.get("licenseKey") || ""
    ).trim();
    const email = (req.nextUrl.searchParams.get("email") || "").trim();

    if (!licenseKey && !email) {
      return NextResponse.json(
        {
          error: "MISSING_PARAM",
          message: "Masukkan Email atau License Key.",
        },
        { status: 400 }
      );
    }

    const user = licenseKey
      ? await findUserByLicenseKey(licenseKey)
      : await findUserByEmail(canonicalizeEmail(email));

    if (!user) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "Akun tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        remainingCredits: user.remainingCredits,
        email: user.email,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Credits sync error:", error);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Gagal menyinkronkan kredit." },
      { status: 500 }
    );
  }
}
