import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createTransaction,
  findLatestPendingByEmail,
  updateTransactionStatus,
} from "@/lib/sheets";
import { createDuitkuInvoice } from "@/lib/duitku";
import { canonicalizeEmail, isValidEmail } from "@/lib/email";

const checkoutRateLimit = new Map<string, { count: number; resetAt: number }>();

function isCheckoutRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = checkoutRateLimit.get(ip);
  if (!entry || now > entry.resetAt) {
    checkoutRateLimit.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return false;
  }
  if (entry.count >= 10) return true;
  entry.count += 1;
  return false;
}

const PACKAGES: Record<
  string,
  { amount: number; credits: number; name: string }
> = {
  pejuang: { amount: 15000, credits: 5, name: "Paket Pejuang (5 Kredit)" },
  ngebut: { amount: 30000, credits: 12, name: "Paket Ngebut (12 Kredit)" },
  allin: { amount: 70000, credits: 25, name: "Paket All-In (25 Kredit)" },
};

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (isCheckoutRateLimited(ip)) {
      return NextResponse.json(
        {
          error: "RATE_LIMITED",
          message: "Terlalu banyak permintaan checkout. Coba lagi nanti.",
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const rawEmail = (body.email || "").trim().toLowerCase();
    const packageId = (body.packageId || "").trim().toLowerCase();
    const forceNew = Boolean(body.forceNew);

    if (!rawEmail || !isValidEmail(rawEmail)) {
      return NextResponse.json(
        { error: "INVALID_EMAIL", message: "Format email tidak valid." },
        { status: 400 }
      );
    }

    const email = canonicalizeEmail(rawEmail);

    const pkg = PACKAGES[packageId];
    if (!pkg) {
      return NextResponse.json(
        { error: "INVALID_PACKAGE", message: "Paket kredit tidak ditemukan." },
        { status: 400 }
      );
    }

    const latestPending = await findLatestPendingByEmail(email);
    if (latestPending) {
      const createdTime = new Date(latestPending.createdAt).getTime();
      const isExpired =
        !isNaN(createdTime) && Date.now() - createdTime >= 60 * 60 * 1000;

      if (isExpired || forceNew) {
        await updateTransactionStatus(latestPending.rowIndex, "CLOSED");
      } else {
        return NextResponse.json(
          {
            error: "PENDING_EXISTS",
            message: "Anda masih memiliki transaksi yang belum dibayar.",
            pendingOrder: {
              orderId: latestPending.orderId,
              packageName: latestPending.packageName,
              amount: latestPending.amount,
              paymentUrl: latestPending.paymentUrl,
            },
          },
          { status: 409 }
        );
      }
    }

    const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
    const orderId = `INV-${Date.now()}-${rand}`;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const invoice = await createDuitkuInvoice({
      orderId,
      amount: pkg.amount,
      email,
      packageName: pkg.name,
      callbackUrl: `${appUrl}/api/duitku-callback`,
      returnUrl: `${appUrl}/?payment=success&email=${encodeURIComponent(email)}`,
    });

    await createTransaction({
      orderId,
      email,
      packageName: pkg.name,
      creditsAdded: pkg.credits,
      amount: pkg.amount,
      status: "PENDING",
      paymentUrl: invoice.paymentUrl,
    });

    return NextResponse.json(
      {
        orderId,
        paymentUrl: invoice.paymentUrl,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      {
        error: "INTERNAL_ERROR",
        message: "Gagal membuat tautan pembayaran.",
      },
      { status: 500 }
    );
  }
}
