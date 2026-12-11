import crypto from "crypto";

const APPS_SCRIPT_URL = process.env.GOOGLE_APPS_SCRIPT_URL;
const APPS_SCRIPT_SECRET = process.env.GOOGLE_APPS_SCRIPT_SECRET;

export interface UserRow {
  rowIndex: number;
  licenseKey: string;
  email: string;
  remainingCredits: number;
  createdAt: string;
  lastUsedAt: string;
}

export interface TransactionRow {
  rowIndex: number;
  orderId: string;
  email: string;
  packageName: string;
  creditsAdded: number;
  amount: number;
  status: string;
  createdAt: string;
  paymentUrl?: string;
}

async function callAppsScript<T>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  if (!APPS_SCRIPT_URL || !APPS_SCRIPT_SECRET) {
    throw new Error(
      "Missing GOOGLE_APPS_SCRIPT_URL or GOOGLE_APPS_SCRIPT_SECRET."
    );
  }

  const res = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      secret: APPS_SCRIPT_SECRET,
      action,
      ...payload,
    }),
    redirect: "follow",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apps Script error (${res.status}): ${text}`);
  }

  const data = await res.json();
  if (data.error) {
    throw new Error(`Apps Script returned error: ${data.error}`);
  }
  return data as T;
}

export function generateLicenseKey(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(8);
  let suffix = "";
  for (let i = 0; i < 8; i++) {
    suffix += chars.charAt(bytes[i] % chars.length);
  }
  return `JOB-${suffix}`;
}

export async function findUserByLicenseKey(
  licenseKey: string
): Promise<UserRow | null> {
  const res = await callAppsScript<{ user: UserRow | null }>(
    "findUserByLicenseKey",
    { licenseKey }
  );
  return res.user;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const res = await callAppsScript<{ user: UserRow | null }>(
    "findUserByEmail",
    { email }
  );
  return res.user;
}

export async function createUser(
  licenseKey: string,
  email: string,
  credits: number
): Promise<void> {
  await callAppsScript("createUser", { licenseKey, email, credits });
}

export async function updateUserCredits(
  rowIndex: number,
  newCredits: number
): Promise<void> {
  await callAppsScript("updateUserCredits", { rowIndex, newCredits });
}

export async function deductCreditAtomic(
  licenseKey: string
): Promise<{ ok: boolean; rowIndex?: number; remainingCredits?: number }> {
  return callAppsScript<{
    ok: boolean;
    rowIndex?: number;
    remainingCredits?: number;
  }>("deductCredit", { licenseKey });
}

export async function createTransaction(params: {
  orderId: string;
  email: string;
  packageName: string;
  creditsAdded: number;
  amount: number;
  status: string;
  paymentUrl?: string;
}): Promise<void> {
  await callAppsScript("createTransaction", params);
}

export async function findTransactionByOrderId(
  orderId: string
): Promise<TransactionRow | null> {
  const res = await callAppsScript<{ transaction: TransactionRow | null }>(
    "findTransactionByOrderId",
    { orderId }
  );
  return res.transaction;
}

export async function updateTransactionStatus(
  rowIndex: number,
  status: string
): Promise<void> {
  await callAppsScript("updateTransactionStatus", { rowIndex, status });
}

export async function findLatestPendingByEmail(
  email: string
): Promise<TransactionRow | null> {
  const res = await callAppsScript<{ transaction: TransactionRow | null }>(
    "findLatestPendingByEmail",
    { email }
  );
  return res.transaction;
}
