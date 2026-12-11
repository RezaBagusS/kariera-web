import { Resend } from "resend";

export async function sendLicenseKeyEmail(params: {
  to: string;
  licenseKey: string;
  credits: number;
  isTopUp?: boolean;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("Missing RESEND_API_KEY");
  }
  const resend = new Resend(apiKey);
  const FROM_EMAIL =
    process.env.RESEND_FROM_EMAIL || "Kariera.my.id <noreply@kariera.my.id>";
  const subject = params.isTopUp
    ? `[Kariera.my.id] Top Up Berhasil — Total ${params.credits} Kredit`
    : `[Kariera.my.id] License Key & 2 Kredit Gratis Anda`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #141413; background: #FAF9F6; border: 1px solid #E5E5E0; border-radius: 8px;">
      <h2 style="margin: 0 0 12px; font-size: 20px; color: #141413;">Kariera.my.id</h2>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #5C5C57;">
        ${
          params.isTopUp
            ? "Pembayaran Anda telah kami terima. Saldo kredit Anda telah diperbarui."
            : "Terima kasih telah mendaftar di Kariera.my.id. Berikut adalah License Key untuk mengaktifkan ekstensi Chrome Anda:"
        }
      </p>
      <div style="background: #FFFFFF; border: 1px solid #E5E5E0; border-radius: 6px; padding: 16px; margin-bottom: 16px; text-align: center;">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #5C5C57; margin-bottom: 6px;">License Key</div>
        <div style="font-family: monospace; font-size: 22px; font-weight: 700; color: #1D4ED8; letter-spacing: 0.05em;">${params.licenseKey}</div>
        <div style="font-size: 13px; color: #141413; margin-top: 8px;">Sisa Saldo: <strong>${params.credits} Kredit</strong></div>
      </div>
      <p style="margin: 0 0 8px; font-size: 13px; color: #5C5C57;">
        Cara pakai: Buka ekstensi Chrome Kariera.my.id, masukkan License Key di atas, unggah PDF CV Anda (diproses 100% lokal di browser), lalu buka lowongan di LinkedIn, JobStreet, atau Glints.
      </p>
      <hr style="border: none; border-top: 1px solid #E5E5E0; margin: 20px 0;" />
      <p style="margin: 0; font-size: 12px; color: #5C5C57;">
        Butuh bantuan? Hubungi rezabagussaputrait@gmail.com atau WhatsApp 081331739568.
      </p>
    </div>
  `;

  const { error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    subject,
    html,
  });

  if (error) {
    throw new Error(`Resend error: ${error.message}`);
  }
}
