import { NextRequest, NextResponse } from "next/server";
import {
  createUser,
  findUserByEmail,
  generateLicenseKey,
} from "@/lib/sheets";
import { sendLicenseKeyEmail } from "@/lib/resend";

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "10minutemail.com",
  "guerrillamail.com",
  "yopmail.com",
  "throwawaymail.com",
  "getnada.com",
  "temp-mail.org",
  "trashmail.com",
  "sharklasers.com",
  "dispostable.com",
]);

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = (body.email || "").trim().toLowerCase();

    if (!email || !isValidEmail(email)) {
      return NextResponse.json(
        { error: "INVALID_EMAIL", message: "Format email tidak valid." },
        { status: 400 }
      );
    }

    const domain = email.split("@")[1];
    if (DISPOSABLE_DOMAINS.has(domain)) {
      return NextResponse.json(
        {
          error: "DISPOSABLE_EMAIL",
          message: "Gunakan alamat email permanen (bukan email sementara).",
        },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        {
          error: "ALREADY_CLAIMED",
          message: "Email ini sudah pernah mengklaim kredit gratis.",
        },
        { status: 409 }
      );
    }

    const licenseKey = generateLicenseKey();
    await createUser(licenseKey, email, 2);
    await sendLicenseKeyEmail({
      to: email,
      licenseKey,
      credits: 2,
      isTopUp: false,
    });

    return NextResponse.json(
      {
        message: "2 Kredit Gratis berhasil dikirim ke email Anda.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Claim-free error:", error);
    return NextResponse.json(
      {
        error: "INTERNAL_ERROR",
        message: "Gagal memproses klaim kredit gratis.",
      },
      { status: 500 }
    );
  }
}
