import { NextRequest, NextResponse } from "next/server";
import { findUserByLicenseKey } from "@/lib/sheets";

export async function GET(req: NextRequest) {
  try {
    const licenseKey = (
      req.nextUrl.searchParams.get("licenseKey") || ""
    ).trim();

    if (!licenseKey) {
      return NextResponse.json(
        { error: "MISSING_KEY", message: "License Key wajib diisi." },
        { status: 400 }
      );
    }

    const user = await findUserByLicenseKey(licenseKey);
    if (!user) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "License Key tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { remainingCredits: user.remainingCredits },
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
