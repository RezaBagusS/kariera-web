import { NextRequest, NextResponse } from "next/server";
import { deductCreditAtomic, updateUserCredits } from "@/lib/sheets";
import { createDeepSeekStream } from "@/lib/deepseek";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const licenseKey = (body.licenseKey || "").trim();
    const jobTitle = (body.jobTitle || "").trim();
    const companyName = (body.companyName || "").trim();
    const jobDescription = (body.jobDescription || "").trim().slice(0, 8000);
    const cvText = (body.cvText || "").trim().slice(0, 8000);

    if (!licenseKey || !jobDescription || !cvText) {
      return NextResponse.json(
        {
          error: "INVALID_PAYLOAD",
          message:
            "Pastikan CV sudah diisi dan halaman lowongan terbaca dengan benar.",
        },
        { status: 400 }
      );
    }

    const deduction = await deductCreditAtomic(licenseKey);
    if (!deduction.ok || deduction.rowIndex === undefined || deduction.remainingCredits === undefined) {
      return NextResponse.json(
        {
          error: "INSUFFICIENT_CREDITS",
          message: "License Key tidak valid atau kredit Anda sudah habis.",
        },
        { status: 403 }
      );
    }

    const newCredits = deduction.remainingCredits;

    let stream: ReadableStream<Uint8Array>;
    try {
      stream = await createDeepSeekStream({
        jobTitle: jobTitle || "Posisi Tidak Disebutkan",
        companyName: companyName || "Perusahaan Tidak Disebutkan",
        jobDescription,
        cvText,
      });
    } catch (aiError) {
      await updateUserCredits(deduction.rowIndex, newCredits + 1).catch(() => {});
      throw aiError;
    }

    return new NextResponse(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Remaining-Credits": String(newCredits),
      },
    });
  } catch (error) {
    console.error("Analyze error:", error);
    return NextResponse.json(
      {
        error: "INTERNAL_ERROR",
        message: "Terjadi kesalahan saat menganalisis lowongan.",
      },
      { status: 500 }
    );
  }
}
