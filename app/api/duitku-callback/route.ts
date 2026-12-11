import { NextRequest, NextResponse } from "next/server";
import {
  createUser,
  findTransactionByOrderId,
  findUserByEmail,
  generateLicenseKey,
  updateTransactionStatus,
  updateUserCredits,
} from "@/lib/sheets";
import { verifyDuitkuCallbackSignature } from "@/lib/duitku";
import { sendLicenseKeyEmail } from "@/lib/resend";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const merchantCode = String(formData.get("merchantCode") || "");
    const amount = String(formData.get("amount") || "");
    const merchantOrderId = String(formData.get("merchantOrderId") || "");
    const signature = String(formData.get("signature") || "");
    const resultCode = String(formData.get("resultCode") || "");

    const expectedMerchant = process.env.DUITKU_MERCHANT_CODE || "";
    if (expectedMerchant && merchantCode !== expectedMerchant) {
      return new NextResponse("Invalid merchant", { status: 400 });
    }

    const isValid = verifyDuitkuCallbackSignature({
      merchantCode,
      amount,
      merchantOrderId,
      signature,
    });

    if (!isValid) {
      return new NextResponse("Invalid signature", { status: 400 });
    }

    const tx = await findTransactionByOrderId(merchantOrderId);
    if (!tx) {
      return new NextResponse("Transaction not found", { status: 404 });
    }

    if (tx.status === "PAID") {
      return new NextResponse("OK", { status: 200 });
    }

    if (Number(amount) !== tx.amount) {
      return new NextResponse("Amount mismatch", { status: 400 });
    }

    if (resultCode === "00") {
      await updateTransactionStatus(tx.rowIndex, "PAID");

      const existingUser = await findUserByEmail(tx.email);
      let finalLicenseKey: string;
      let totalCredits: number;

      if (existingUser) {
        finalLicenseKey = existingUser.licenseKey;
        totalCredits = existingUser.remainingCredits + tx.creditsAdded;
        await updateUserCredits(existingUser.rowIndex, totalCredits);
      } else {
        finalLicenseKey = generateLicenseKey();
        totalCredits = tx.creditsAdded;
        await createUser(finalLicenseKey, tx.email, totalCredits);
      }

      await sendLicenseKeyEmail({
        to: tx.email,
        licenseKey: finalLicenseKey,
        credits: totalCredits,
        isTopUp: true,
      });
    } else {
      await updateTransactionStatus(tx.rowIndex, "FAILED");
    }

    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error("Duitku callback error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
