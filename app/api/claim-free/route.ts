import { NextRequest, NextResponse } from "next/server";
import {
  createUser,
  findUserByEmail,
  generateLicenseKey,
} from "@/lib/sheets";
import { sendLicenseKeyEmail } from "@/lib/resend";
import { canonicalizeEmail, isValidEmail } from "@/lib/email";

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

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return false;
  }
  if (entry.count >= 5) return true;
  entry.count += 1;
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (isRateLimited(ip)) {
      return NextResponse.json(
        {
          error: "RATE_LIMITED",
          message: "Terlalu banyak permintaan. Coba lagi nanti.",
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const rawEmail = (body.email || "").trim().toLowerCase();

    if (!rawEmail || !isValidEmail(rawEmail)) {
      return NextResponse.json(
        { error: "INVALID_EMAIL", message: "Format email tidak valid." },
        { status: 400 }
      );
    }

    const email = canonicalizeEmail(rawEmail);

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
