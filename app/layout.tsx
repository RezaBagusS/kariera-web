import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Kariera.my.id — Sesuaikan CV & Cover Letter untuk Setiap Lowongan",
  description:
    "Ekstensi Chrome untuk mencocokkan CV dengan deskripsi lowongan LinkedIn, JobStreet, dan Glints. Dapatkan skor ATS, revisi bullet points CV, cover letter, dan prediksi pertanyaan interview.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#FAF9F6] text-[#141413] antialiased">
        {children}
      </body>
    </html>
  );
}
