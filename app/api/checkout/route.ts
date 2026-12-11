import { NextRequest, NextResponse } from "next/server";
import { createTransaction } from "@/lib/sheets";
import { createDuitkuInvoice } from "@/lib/duitku";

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
    const body = await req.json();
    const email = (body.email || "").trim().toLowerCase();
    const packageId = (body.packageId || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "INVALID_EMAIL", message: "Format email tidak valid." },
        { status: 400 }
      );
    }

    const pkg = PACKAGES[packageId];
    if (!pkg) {
      return NextResponse.json(
        { error: "INVALID_PACKAGE", message: "Paket kredit tidak ditemukan." },
        { status: 400 }
      );
    }

    const orderId = `INV-${Date.now()}`;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    await createTransaction({
      orderId,
      email,
      packageName: pkg.name,
      creditsAdded: pkg.credits,
      amount: pkg.amount,
      status: "PENDING",
    });

    const invoice = await createDuitkuInvoice({
      orderId,
      amount: pkg.amount,
      email,
      packageName: pkg.name,
      callbackUrl: `${appUrl}/api/duitku-callback`,
      returnUrl: `${appUrl}/?payment=success&email=${encodeURIComponent(email)}`,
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
