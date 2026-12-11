import crypto from "crypto";

const DUITKU_ENV = process.env.DUITKU_ENV || "sandbox";
const DUITKU_MERCHANT_CODE = process.env.DUITKU_MERCHANT_CODE || "";
const DUITKU_API_KEY = process.env.DUITKU_API_KEY || "";

const BASE_URL =
  DUITKU_ENV === "production"
    ? "https://passport.duitku.com/webapi/api/merchant/v2/inquiry"
    : "https://sandbox.duitku.com/webapi/api/merchant/v2/inquiry";

export async function createDuitkuInvoice(params: {
  orderId: string;
  amount: number;
  email: string;
  packageName: string;
  callbackUrl: string;
  returnUrl: string;
}): Promise<{ paymentUrl: string; reference: string }> {
  const signature = crypto
    .createHash("md5")
    .update(
      `${DUITKU_MERCHANT_CODE}${params.orderId}${params.amount}${DUITKU_API_KEY}`
    )
    .digest("hex");

  const payload = {
    merchantCode: DUITKU_MERCHANT_CODE,
    paymentAmount: params.amount,
    paymentMethod: "SP",
    merchantOrderId: params.orderId,
    productDetails: params.packageName,
    email: params.email,
    callbackUrl: params.callbackUrl,
    returnUrl: params.returnUrl,
    signature,
    expiryPeriod: 60,
  };

  const res = await fetch(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Duitku inquiry failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  if (!data.paymentUrl) {
    throw new Error(`Duitku missing paymentUrl: ${JSON.stringify(data)}`);
  }

  return {
    paymentUrl: data.paymentUrl,
    reference: data.reference || "",
  };
}

export function verifyDuitkuCallbackSignature(params: {
  merchantCode: string;
  amount: string;
  merchantOrderId: string;
  signature: string;
}): boolean {
  const expected = crypto
    .createHash("md5")
    .update(
      `${params.merchantCode}${params.amount}${params.merchantOrderId}${DUITKU_API_KEY}`
    )
    .digest("hex");

  return expected.toLowerCase() === params.signature.toLowerCase();
}
