"use client";

import { useEffect, useState } from "react";
import { Check, X, ArrowRight, Lock, Mail, MessageSquare } from "lucide-react";

type OutputTab = "ats" | "cv" | "cover" | "interview";
type LegalModal = "terms" | "privacy" | "refund" | null;

interface CheckoutPackage {
  id: "pejuang" | "ngebut" | "allin";
  name: string;
  price: string;
  credits: number;
  perUnit: string;
  badge?: string;
}

const PACKAGES: CheckoutPackage[] = [
  {
    id: "pejuang",
    name: "Paket Pejuang",
    price: "Rp15.000",
    credits: 5,
    perUnit: "Rp3.000 per analisis",
  },
  {
    id: "ngebut",
    name: "Paket Ngebut",
    price: "Rp30.000",
    credits: 12,
    perUnit: "Rp2.500 per analisis",
    badge: "PALING LARIS • HEMAT 17%",
  },
  {
    id: "allin",
    name: "Paket All-In",
    price: "Rp70.000",
    credits: 25,
    perUnit: "Rp2.800 per analisis",
    badge: "HEMAT 7%",
  },
];

function KarieraLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="28" height="28" rx="6" fill="#141413" />
      <path
        d="M8.5 7.5V20.5M8.5 14L15.5 7.5M12 11.5L19.5 20.5"
        stroke="#FAF9F6"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19.5" cy="8.5" r="2.5" fill="#1D4ED8" />
    </svg>
  );
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<OutputTab>("ats");

  // Claim Free Modal
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimEmail, setClaimEmail] = useState("");
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimMsg, setClaimMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Checkout Modal
  const [selectedPkg, setSelectedPkg] = useState<CheckoutPackage | null>(null);
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutErr, setCheckoutErr] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<{
    orderId: string;
    packageName: string;
    amount: number;
    paymentUrl?: string;
  } | null>(null);

  // Legal Modal
  const [legalModal, setLegalModal] = useState<LegalModal>(null);

  // Payment Success Banner
  const [paymentSuccessOrder, setPaymentSuccessOrder] = useState<string | null>(
    null
  );

  // Cek Kredit Modal
  const [checkOpen, setCheckOpen] = useState(false);
  const [checkQuery, setCheckQuery] = useState("");
  const [checkLoading, setCheckLoading] = useState(false);
  const [checkResult, setCheckResult] = useState<{
    credits: number;
    email: string;
  } | null>(null);
  const [checkErr, setCheckErr] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("resultCode") === "00") {
      setPaymentSuccessOrder(params.get("email") || "Anda");
    }
  }, []);

  async function handleCheckCredits(e: React.FormEvent) {
    e.preventDefault();
    const q = checkQuery.trim();
    if (!q) return;
    setCheckLoading(true);
    setCheckErr(null);
    setCheckResult(null);
    try {
      const param = q.includes("@")
        ? `email=${encodeURIComponent(q)}`
        : `licenseKey=${encodeURIComponent(q)}`;
      const res = await fetch(`/api/credits?${param}`);
      const data = await res.json();
      if (!res.ok) {
        setCheckErr(data.message || "Akun tidak ditemukan.");
      } else {
        setCheckResult({
          credits: data.remainingCredits,
          email: data.email,
        });
      }
    } catch {
      setCheckErr("Terjadi kesalahan jaringan.");
    } finally {
      setCheckLoading(false);
    }
  }

  async function handleClaimFree(e: React.FormEvent) {
    e.preventDefault();
    setClaimLoading(true);
    setClaimMsg(null);
    try {
      const res = await fetch("/api/claim-free", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: claimEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClaimMsg({ type: "err", text: data.message || "Gagal memproses." });
      } else {
        setClaimMsg({
          type: "ok",
          text: "License Key & 2 Kredit Gratis telah dikirim ke email Anda.",
        });
        setClaimEmail("");
      }
    } catch {
      setClaimMsg({ type: "err", text: "Terjadi kesalahan jaringan." });
    } finally {
      setClaimLoading(false);
    }
  }

  async function submitCheckout(forceNew = false) {
    if (!selectedPkg) return;
    setCheckoutLoading(true);
    setCheckoutErr(null);
    if (forceNew) setPendingOrder(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: checkoutEmail,
          packageId: selectedPkg.id,
          forceNew,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.error === "PENDING_EXISTS") {
        setPendingOrder(data.pendingOrder);
        setCheckoutErr(data.message);
      } else if (!res.ok) {
        setCheckoutErr(data.message || "Gagal membuat pembayaran.");
      } else if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
      }
    } catch {
      setCheckoutErr("Terjadi kesalahan jaringan.");
    } finally {
      setCheckoutLoading(false);
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    await submitCheckout(false);
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* 1. Top Navigation */}
      <header className="h-14 border-b border-[#E5E5E0] bg-[#FAF9F6] sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-5 h-full flex items-center justify-between">
          <a
            href="#"
            className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-[#141413] text-base"
          >
            <KarieraLogo className="w-6 h-6" />
            <span>Kariera.my.id</span>
          </a>
          <nav className="flex items-center gap-6 text-sm text-[#5C5C57]">
            <a href="#cara-kerja" className="hover:text-[#141413] hidden sm:inline">
              Cara Kerja
            </a>
            <a href="#harga" className="hover:text-[#141413] hidden sm:inline">
              Harga
            </a>
            <a href="#faq" className="hover:text-[#141413] hidden sm:inline">
              FAQ
            </a>
            <button
              onClick={() => {
                setCheckOpen(true);
                setCheckErr(null);
                setCheckResult(null);
              }}
              className="hover:text-[#141413] cursor-pointer"
            >
              Cek Kredit
            </button>
            <button
              onClick={() => setClaimOpen(true)}
              className="px-3.5 py-1.5 rounded-md bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              Coba Gratis
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {paymentSuccessOrder && (
          <div className="bg-[#F0FDF4] border-b border-[#BBF7D0] text-[#166534] text-xs py-3 px-5">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
              <span>
                <strong>Pembayaran berhasil!</strong> Kredit telah ditambahkan ke
                akun Anda ({paymentSuccessOrder}). Cek email untuk melihat License
                Key &amp; saldo terbaru.
              </span>
              <button
                onClick={() => setPaymentSuccessOrder(null)}
                className="text-[#166534] hover:opacity-70 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        {/* 2. Hero Section */}
        <section className="py-10 md:py-12 border-b border-[#E5E5E0]">
          <div className="max-w-5xl mx-auto px-5 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-[#141413] leading-[1.2]">
                Sesuaikan CV &amp; Cover Letter untuk Setiap Lowongan dalam 15 Detik.
              </h1>
              <p className="text-base text-[#5C5C57] leading-relaxed max-w-xl">
                Ekstensi Chrome yang membaca deskripsi lowongan langsung di
                LinkedIn, JobStreet, atau Talentics, lalu mencocokkannya dengan CV
                Anda untuk menghasilkan skor ATS, revisi poin pengalaman,
                cover letter, dan prediksi pertanyaan interview.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={() => setClaimOpen(true)}
                  className="px-5 py-2.5 rounded-md bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  Klaim 2 Kredit Gratis
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#contoh-output"
                  className="px-4 py-2.5 rounded-md bg-white border border-[#E5E5E0] text-[#141413] text-sm font-medium hover:bg-[#F3F2EE] transition-colors"
                >
                  Lihat Contoh Output
                </a>
              </div>
              <p className="text-xs text-[#5C5C57] pt-1">
                Berfungsi di LinkedIn, JobStreet, dan Talentics • Tanpa langganan
              </p>
            </div>

            {/* Interactive Specimen Card */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
                  <div>
                    <div className="text-xs text-[#5C5C57]">
                      Digital Marketing Specialist
                    </div>
                    <div className="text-sm font-semibold text-[#141413]">
                      PT Maju Bersama
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] uppercase tracking-wider text-[#5C5C57]">
                      Skor ATS
                    </div>
                    <div className="font-mono-data text-lg font-bold text-[#166534]">
                      74/100
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-[#5C5C57] mb-2">
                    Missing Keywords
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["Meta Ads ROAS", "Google Analytics 4", "A/B Testing"].map(
                      (kw) => (
                        <span
                          key={kw}
                          className="font-mono-data text-xs px-2 py-0.5 rounded bg-[#F4F4F5] border border-[#E4E4E7] text-[#3F3F46]"
                        >
                          {kw}
                        </span>
                      )
                    )}
                  </div>
                </div>

                <div className="border-t border-[#E5E5E0] pt-3 space-y-2 text-xs">
                  <div className="text-[#5C5C57]">Revisi Poin CV:</div>
                  <p className="text-[#991B1B] line-through bg-[#FEF2F2] border border-[#FECACA] rounded px-2.5 py-1.5">
                    Mengelola akun Instagram dan membuat konten harian.
                  </p>
                  <p className="text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] rounded px-2.5 py-1.5 font-medium">
                    Mengelola kampanye Meta Ads &amp; konten Instagram dengan
                    optimasi A/B testing untuk meningkatkan engagement sebesar
                    32%.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Problem & Mechanism */}
        <section id="cara-kerja" className="py-10 md:py-12 border-b border-[#E5E5E0]">
          <div className="max-w-5xl mx-auto px-5">
            <div className="max-w-2xl mb-6">
              <h2 className="text-2xl font-semibold tracking-tight text-[#141413]">
                Berhenti mengirim satu CV yang sama ke puluhan lowongan.
              </h2>
              <p className="text-sm text-[#5C5C57] mt-2 leading-relaxed">
                Sistem ATS menyaring kandidat berdasarkan kesesuaian kata kunci
                dan konteks pengalaman. Bandingkan alur kerja manual dengan
                Kariera.my.id.
              </p>
            </div>

            {/* Platform & Cara Pakai */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-6">
              <div className="lg:col-span-4 bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-3">
                <div className="text-xs font-mono-data uppercase tracking-wider text-[#5C5C57]">
                  Platform yang Didukung
                </div>
                <div className="flex flex-wrap gap-2">
                  {["LinkedIn Jobs", "JobStreet", "Talentics"].map((p) => (
                    <span
                      key={p}
                      className="font-mono-data text-xs px-2.5 py-1 rounded bg-[#FAF9F6] border border-[#E5E5E0] text-[#141413]"
                    >
                      {p}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-[#5C5C57] leading-relaxed">
                  Ekstensi otomatis membaca judul posisi, nama perusahaan, dan
                  deskripsi lowongan dari halaman yang sedang Anda buka.
                </p>
              </div>

              <div className="lg:col-span-8 bg-white border border-[#E5E5E0] rounded-lg p-5">
                <div className="text-xs font-mono-data uppercase tracking-wider text-[#5C5C57] mb-3">
                  Detail Cara Penggunaan (4 Langkah)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-md bg-[#FAF9F6] border border-[#E5E5E0]">
                    <div className="font-semibold text-[#141413] mb-0.5">
                      1. Klaim License Key
                    </div>
                    <p className="text-[#5C5C57]">
                      Klik &ldquo;Coba Gratis&rdquo; untuk mendapatkan License
                      Key + 2 kredit gratis via email.
                    </p>
                  </div>
                  <div className="p-3 rounded-md bg-[#FAF9F6] border border-[#E5E5E0]">
                    <div className="font-semibold text-[#141413] mb-0.5">
                      2. Pasang Ekstensi Chrome
                    </div>
                    <p className="text-[#5C5C57]">
                      Tambahkan ekstensi Kariera.my.id ke browser Chrome Anda.
                    </p>
                  </div>
                  <div className="p-3 rounded-md bg-[#FAF9F6] border border-[#E5E5E0]">
                    <div className="font-semibold text-[#141413] mb-0.5">
                      3. Masukkan Key &amp; Teks CV
                    </div>
                    <p className="text-[#5C5C57]">
                      Isi License Key dan tempel teks CV sekali saja (tersimpan
                      100% lokal di browser).
                    </p>
                  </div>
                  <div className="p-3 rounded-md bg-[#FAF9F6] border border-[#E5E5E0]">
                    <div className="font-semibold text-[#141413] mb-0.5">
                      4. Buka Lowongan &amp; Analisis
                    </div>
                    <p className="text-[#5C5C57]">
                      Buka detail lowongan di LinkedIn, JobStreet, atau Talentics,
                      lalu klik &ldquo;Analisis Lowongan&rdquo;.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E5E5E0]">
                <div className="p-6 space-y-3">
                  <div className="text-xs font-mono-data uppercase tracking-wider text-[#5C5C57]">
                    Melamar Cara Lama (Manual)
                  </div>
                  <ul className="space-y-2.5 text-sm text-[#5C5C57]">
                    <li className="flex items-start gap-2.5">
                      <X className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5" />
                      <span>
                        Membaca ulang deskripsi lowongan dan menebak kata kunci
                        penting secara manual.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <X className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5" />
                      <span>
                        Menghabiskan 30–45 menit per lowongan untuk menulis
                        cover letter dari nol.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <X className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5" />
                      <span>
                        Tidak tahu celah CV yang kemungkinan besar akan
                        ditanyakan HRD saat interview.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="p-6 space-y-3">
                  <div className="text-xs font-mono-data uppercase tracking-wider text-[#1D4ED8]">
                    Dengan Kariera.my.id (1 Klik)
                  </div>
                  <ul className="space-y-2.5 text-sm text-[#141413]">
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                      <span>
                        Ekstrak deskripsi lowongan langsung dari halaman
                        LinkedIn, JobStreet, atau Talentics.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                      <span>
                        Hasilkan skor ATS, revisi poin CV, dan cover letter
                        otomatis dalam 15 detik.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                      <span>
                        Dapatkan 4 prediksi pertanyaan interview berdasarkan
                        celah nyata di CV Anda.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Preview 4 Output */}
        <section id="contoh-output" className="py-10 md:py-12 border-b border-[#E5E5E0]">
          <div className="max-w-5xl mx-auto px-5">
            <div className="max-w-2xl mb-6">
              <h2 className="text-2xl font-semibold tracking-tight text-[#141413]">
                4 Aset Lamaran Siap Pakai
              </h2>
              <p className="text-sm text-[#5C5C57] mt-2">
                Contoh output nyata untuk lowongan{" "}
                <span className="text-[#141413] font-medium">
                  Product Manager
                </span>{" "}
                di perusahaan teknologi.
              </p>
            </div>

            <div className="bg-white border border-[#E5E5E0] rounded-lg">
              <div className="flex border-b border-[#E5E5E0] overflow-x-auto">
                {[
                  { id: "ats", label: "Skor ATS" },
                  { id: "cv", label: "Revisi CV" },
                  { id: "cover", label: "Cover Letter" },
                  { id: "interview", label: "Interview" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as OutputTab)}
                    className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                      activeTab === tab.id
                        ? "border-[#1D4ED8] text-[#1D4ED8]"
                        : "border-transparent text-[#5C5C57] hover:text-[#141413]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-6 text-sm leading-relaxed text-[#141413]">
                {activeTab === "ats" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-data text-xl font-bold text-[#166534]">
                        82/100
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534]">
                        Kecocokan Tinggi
                      </span>
                    </div>
                    <p className="text-[#5C5C57]">
                      Pengalaman Anda dalam mengelola backlog produk dan
                      berkoordinasi dengan tim engineering sudah sangat relevan.
                      Namun, lowongan ini menekankan metrik retensi dan
                      eksperimen A/B yang belum tertulis eksplisit di CV Anda.
                    </p>
                    <div>
                      <div className="font-medium mb-1.5">
                        Missing Keywords:
                      </div>
                      <ul className="list-disc pl-5 text-[#5C5C57] space-y-1">
                        <li>
                          <span className="font-mono-data text-[#141413]">
                            Cohort Retention
                          </span>{" "}
                          — Diperlukan untuk mengukur keberhasilan fitur pasca-rilis.
                        </li>
                        <li>
                          <span className="font-mono-data text-[#141413]">
                            PRD (Product Requirements Document)
                          </span>{" "}
                          — Disebutkan sebagai tanggung jawab utama mingguan.
                        </li>
                      </ul>
                    </div>
                  </div>
                )}

                {activeTab === "cv" && (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-md bg-[#FAF9F6] border border-[#E5E5E0] space-y-2">
                      <div className="text-xs text-[#5C5C57]">
                        1. Sebelum: &ldquo;Membantu tim membuat fitur baru di
                        aplikasi mobile.&rdquo;
                      </div>
                      <div className="text-sm text-[#141413] font-medium">
                        Sesudah: &ldquo;Menyusun PRD dan memimpin peluncuran 3
                        fitur onboarding pada aplikasi mobile, meningkatkan
                        aktivasi pengguna baru sebesar 18% dalam 2 kuartal.&rdquo;
                      </div>
                    </div>
                    <div className="p-3.5 rounded-md bg-[#FAF9F6] border border-[#E5E5E0] space-y-2">
                      <div className="text-xs text-[#5C5C57]">
                        2. Sebelum: &ldquo;Melakukan riset pengguna dan
                        wawancara.&rdquo;
                      </div>
                      <div className="text-sm text-[#141413] font-medium">
                        Sesudah: &ldquo;Mengeksekusi 20+ wawancara pengguna dan
                        analisis funnel untuk mengidentifikasi hambatan checkout,
                        menurunkan drop-off sebesar 12%.&rdquo;
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "cover" && (
                  <div className="space-y-3 max-w-2xl">
                    <div className="font-mono-data text-xs bg-[#F4F4F5] border border-[#E4E4E7] px-3 py-2 rounded">
                      Subjek Email: Lamaran Product Manager - Andi Pratama
                    </div>
                    <p>Yth. Tim Rekrutmen,</p>
                    <p className="text-[#5C5C57]">
                      Saya menulis surat ini untuk melamar posisi Product
                      Manager. Selama 2 tahun terakhir menangani produk aplikasi
                      transaksi harian, saya terbiasa menerjemahkan kebutuhan
                      pengguna menjadi PRD yang terukur dan bekerja erat dengan
                      tim engineering serta desain.
                    </p>
                    <p className="text-[#5C5C57]">
                      Pada proyek terakhir, saya memimpin perbaikan alur
                      onboarding yang berhasil meningkatkan aktivasi pengguna
                      baru sebesar 18%. Saya yakin pengalaman ini relevan dengan
                      fokus tim Anda dalam mengoptimalkan retensi pengguna.
                    </p>
                  </div>
                )}

                {activeTab === "interview" && (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <div className="font-medium">
                        Q1: Di CV Anda belum terlihat pengalaman spesifik
                        mengukur Cohort Retention. Bagaimana cara Anda
                        mengevaluasi keberhasilan sebuah fitur?
                      </div>
                      <p className="text-[#5C5C57]">
                        Strategi Jawaban: Akui bahwa istilah cohort belum
                        tertulis, lalu jelaskan metrik retensi atau repeat usage
                        yang pernah Anda pantau pasca-rilis fitur.
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div className="font-medium">
                        Q2: Bagaimana Anda memprioritaskan backlog ketika
                        permintaan dari tim bisnis dan engineering bertabrakan?
                      </div>
                      <p className="text-[#5C5C57]">
                        Strategi Jawaban: Gunakan contoh nyata penggunaan
                        framework RICE atau Impact/Effort matrix dari pengalaman
                        proyek Anda sebelumnya.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 5. Pricing Section */}
        <section id="harga" className="py-10 md:py-12 border-b border-[#E5E5E0]">
          <div className="max-w-5xl mx-auto px-5">
            <div className="max-w-2xl mb-6">
              <h2 className="text-2xl font-semibold tracking-tight text-[#141413]">
                Bayar Sesuai Pemakaian, Tanpa Langganan
              </h2>
              <p className="text-sm text-[#5C5C57] mt-2">
                1 Kredit = 1 analisis lengkap lowongan (Skor ATS, Revisi CV,
                Cover Letter, &amp; Interview). Kredit tidak memiliki masa
                kedaluwarsa.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PACKAGES.map((pkg) => {
                const isPopular = pkg.id === "ngebut";
                return (
                  <div
                    key={pkg.id}
                    className={`relative bg-white rounded-lg p-6 flex flex-col justify-between ${
                      isPopular
                        ? "border-2 border-[#141413]"
                        : "border border-[#E5E5E0]"
                    }`}
                  >
                    {isPopular && pkg.badge && (
                      <span className="font-mono-data text-[10px] font-semibold px-2.5 py-0.5 rounded bg-[#141413] text-white whitespace-nowrap absolute -top-2.5 left-1/2 -translate-x-1/2">
                        {pkg.badge}
                      </span>
                    )}
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="text-base font-semibold text-[#141413] whitespace-nowrap">
                          {pkg.name}
                        </h3>
                        {!isPopular && pkg.badge && (
                          <span className="font-mono-data text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] whitespace-nowrap">
                            {pkg.badge}
                          </span>
                        )}
                      </div>
                      <div className="font-mono-data text-2xl font-bold text-[#141413]">
                        {pkg.price}{" "}
                        <span className="text-xs font-normal text-[#5C5C57]">
                          / {pkg.credits} Kredit
                        </span>
                      </div>
                      <div className="font-mono-data text-xs text-[#5C5C57] mt-1">
                        {pkg.perUnit}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedPkg(pkg);
                        setCheckoutErr(null);
                      }}
                      className={`mt-6 w-full py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                        isPopular
                          ? "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
                          : "bg-[#FAF9F6] border border-[#E5E5E0] text-[#141413] hover:bg-[#F3F2EE]"
                      }`}
                    >
                      Pilih {pkg.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. FAQ */}
        <section id="faq" className="py-10 md:py-12">
          <div className="max-w-3xl mx-auto px-5">
            <h2 className="text-2xl font-semibold tracking-tight text-[#141413] mb-6">
              Pertanyaan yang Sering Diajukan
            </h2>
            <div className="divide-y divide-[#E5E5E0] border-t border-b border-[#E5E5E0]">
              {[
                {
                  q: "Apakah file CV saya disimpan di server Kariera.my.id?",
                  a: "Tidak. File PDF CV Anda diekstrak langsung di browser lokal Anda dan disimpan di chrome.storage.local. Teks CV hanya dikirim sementara saat Anda menekan tombol analisis dan tidak pernah dicatat atau disimpan di database kami.",
                },
                {
                  q: "Bagaimana cara menggunakan ekstensi ini?",
                  a: "Klaim 2 kredit gratis untuk mendapatkan License Key melalui email. Pasang ekstensi Chrome, masukkan License Key, unggah CV Anda sekali saja, lalu buka halaman lowongan di LinkedIn, JobStreet, atau Talentics.",
                },
                {
                  q: "Apakah kredit memiliki masa berlaku?",
                  a: "Tidak ada masa berlaku. Kredit yang Anda beli akan tetap tersimpan sampai Anda menggunakannya.",
                },
                {
                  q: "Metode pembayaran apa saja yang didukung?",
                  a: "Kami menggunakan Duitku yang mendukung QRIS, Virtual Account (BCA, Mandiri, BNI, BRI), serta E-Wallet.",
                },
              ].map((item) => (
                <div key={item.q} className="py-5">
                  <h3 className="text-sm font-semibold text-[#141413]">
                    {item.q}
                  </h3>
                  <p className="text-sm text-[#5C5C57] mt-1.5 leading-relaxed">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 7. Footer (Syarat Mutlak Duitku) */}
      <footer className="bg-[#F3F2EE] border-t border-[#E5E5E0] py-12">
        <div className="max-w-5xl mx-auto px-5 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-semibold text-[#141413]">
              <KarieraLogo className="w-5 h-5" />
              <span>Kariera.my.id</span>
            </div>
            <p className="text-xs text-[#5C5C57] leading-relaxed">
              Alat bantu optimasi lamaran kerja berbasis ekstensi Chrome untuk
              pencari kerja Indonesia.
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-medium text-[#141413]">Kontak Resmi</div>
            <div className="flex items-center gap-2 text-xs text-[#5C5C57]">
              <Mail className="w-3.5 h-3.5" />
              <a
                href="mailto:rezabagussaputrait@gmail.com"
                className="hover:text-[#141413]"
              >
                rezabagussaputrait@gmail.com
              </a>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#5C5C57]">
              <MessageSquare className="w-3.5 h-3.5" />
              <a
                href="https://wa.me/6281331739568"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#141413]"
              >
                WhatsApp: 081331739568
              </a>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-medium text-[#141413]">Legal &amp; Privasi</div>
            <div className="flex flex-col gap-1.5 text-xs text-[#5C5C57]">
              <button
                onClick={() => setLegalModal("terms")}
                className="text-left hover:text-[#141413] cursor-pointer"
              >
                Syarat &amp; Ketentuan
              </button>
              <button
                onClick={() => setLegalModal("privacy")}
                className="text-left hover:text-[#141413] cursor-pointer"
              >
                Kebijakan Privasi
              </button>
              <button
                onClick={() => setLegalModal("refund")}
                className="text-left hover:text-[#141413] cursor-pointer"
              >
                Kebijakan Refund
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Modal: Klaim 2 Kredit Gratis */}
      {claimOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E5E0] rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#141413]">
                Klaim 2 Kredit Gratis
              </h3>
              <button
                onClick={() => setClaimOpen(false)}
                className="text-[#5C5C57] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#5C5C57]">
              Masukkan email aktif Anda. License Key akan dikirimkan otomatis
              (1 email = 1x klaim).
            </p>
            <form onSubmit={handleClaimFree} className="space-y-3">
              <input
                type="email"
                required
                placeholder="nama@email.com"
                value={claimEmail}
                onChange={(e) => setClaimEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5E5E0] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
              {claimMsg && (
                <div
                  className={`text-xs px-3 py-2 rounded border ${
                    claimMsg.type === "ok"
                      ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]"
                      : "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]"
                  }`}
                >
                  {claimMsg.text}
                </div>
              )}
              <button
                type="submit"
                disabled={claimLoading}
                className="w-full py-2.5 rounded-md bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
              >
                {claimLoading ? "Mengirim..." : "Kirim License Key"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Checkout Duitku */}
      {selectedPkg && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E5E0] rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#141413]">
                Checkout — {selectedPkg.name}
              </h3>
              <button
                onClick={() => setSelectedPkg(null)}
                className="text-[#5C5C57] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#FAF9F6] border border-[#E5E5E0] rounded-md p-3 flex items-center justify-between text-sm">
              <span>{selectedPkg.credits} Kredit Analisis</span>
              <span className="font-mono-data font-bold">
                {selectedPkg.price}
              </span>
            </div>
            <form onSubmit={handleCheckout} className="space-y-3">
              <div>
                <label className="block text-xs text-[#5C5C57] mb-1">
                  Email untuk menerima License Key / Top Up
                </label>
                <input
                  type="email"
                  required
                  placeholder="nama@email.com"
                  value={checkoutEmail}
                  onChange={(e) => setCheckoutEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E5E5E0] rounded-md focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              {checkoutErr && (
                <div className="text-xs px-3 py-2.5 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] space-y-2">
                  <div>{checkoutErr}</div>
                  {pendingOrder && (
                    <div className="pt-2 border-t border-[#FECACA] space-y-2">
                      <div className="font-mono-data text-[11px] text-[#7F1D1D]">
                        {pendingOrder.orderId} • {pendingOrder.packageName}
                      </div>
                      <div className="flex gap-2">
                        {pendingOrder.paymentUrl && (
                          <a
                            href={pendingOrder.paymentUrl}
                            className="flex-1 text-center py-1.5 px-3 rounded bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] transition-colors"
                          >
                            Lanjutkan Pembayaran
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => submitCheckout(true)}
                          className="flex-1 py-1.5 px-3 rounded bg-white border border-[#FECACA] text-[#991B1B] font-semibold hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                        >
                          Buat Transaksi Baru
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <button
                type="submit"
                disabled={checkoutLoading}
                className="w-full py-2.5 rounded-md bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                {checkoutLoading
                  ? "Membuat Tautan..."
                  : "Lanjut ke Pembayaran Duitku"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Cek Sisa Kredit */}
      {checkOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E5E0] rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#141413]">
                Cek Sisa Kredit
              </h3>
              <button
                onClick={() => setCheckOpen(false)}
                className="text-[#5C5C57] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCheckCredits} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Masukkan Email atau License Key (JOB-XXXXX)"
                value={checkQuery}
                onChange={(e) => setCheckQuery(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5E5E0] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
              {checkErr && (
                <div className="text-xs px-3 py-2 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]">
                  {checkErr}
                </div>
              )}
              {checkResult && (
                <div className="bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] rounded-md p-3 text-xs space-y-1">
                  <div>Akun: {checkResult.email}</div>
                  <div className="font-mono-data text-base font-bold">
                    Sisa Saldo: {checkResult.credits} Kredit
                  </div>
                </div>
              )}
              <button
                type="submit"
                disabled={checkLoading}
                className="w-full py-2.5 rounded-md bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
              >
                {checkLoading ? "Mengecek..." : "Cek Saldo"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Legal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E5E0] rounded-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#141413]">
                {legalModal === "terms" && "Syarat & Ketentuan"}
                {legalModal === "privacy" && "Kebijakan Privasi"}
                {legalModal === "refund" && "Kebijakan Refund"}
              </h3>
              <button
                onClick={() => setLegalModal(null)}
                className="text-[#5C5C57] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#5C5C57] space-y-2 leading-relaxed">
              {legalModal === "terms" && (
                <p>
                  Layanan Kariera.my.id menyediakan analisis kecocokan CV dan
                  lowongan kerja berbasis AI. Kredit yang dibeli bersifat
                  prabayar dan dapat digunakan kapan saja tanpa masa
                  kedaluwarsa.
                </p>
              )}
              {legalModal === "privacy" && (
                <p>
                  CV Anda diproses 100% secara lokal di browser dan disimpan di
                  chrome.storage.local. Kami tidak menyimpan isi CV Anda di
                  server atau database kami. Kami hanya menyimpan alamat email,
                  License Key, dan riwayat transaksi kredit.
                </p>
              )}
              {legalModal === "refund" && (
                <p>
                  Jika terjadi kegagalan sistem saat kredit terpotong namun
                  hasil analisis tidak muncul, silakan hubungi
                  rezabagussaputrait@gmail.com atau WhatsApp 081331739568 untuk
                  pengembalian kredit atau dana.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
