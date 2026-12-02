"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

const FAQS = [
  {
    q: "Apa itu Kampus Kita?",
    a: "Kampus Kita adalah portal terpadu mahasiswa USU & Polmed yang mengintegrasikan marketplace barang bekas mahasiswa, Open Pre-Order, pelacakan shuttle bus LINUSKU secara real-time, berita kampus, dan direktori layanan mahasiswa.",
  },
  {
    q: "Bagaimana cara menjual barang?",
    a: "Klik tombol 'Jual' di halaman utama Jual Beli atau menu navigasi, isi detail produk, harga, kondisi (Baru/Preloved), serta lokasi COD di kampus, lalu publikasikan.",
  },
  {
    q: "Bagaimana cara mengikuti Open PO?",
    a: "Buka tab Open PO, pilih produk pre-order yang sedang aktif, klik 'Ikuti PO', lalu isi jumlah pesanan dan data kontakmu. Pantau progres kuota langsung dari kartu Open PO.",
  },
  {
    q: "Apa itu LINUSKU?",
    a: "LINUSKU adalah layanan pelacakan armada bus kampus USU secara live (gabungan GPS driver dan crowdsourcing penumpang), lengkap dengan Global Campus Feed dan estimasi jarak halte.",
  },
  {
    q: "Bagaimana melaporkan barang hilang atau mengirim tiket bantuan?",
    a: "Buka menu Lost & Found untuk membuat laporan barang hilang/temuan, atau gunakan tombol 'Kirim Tiket Aduan' di halaman Pusat Bantuan ini untuk mendapatkan kode tiket bantuan.",
  },
];

const GUIDES = [
  {
    title: "Panduan Transaksi Aman (COD Kampus)",
    desc: "Selalu lakukan pertemuan di area ramai seperti Pendopo, Kantin Pusat, atau Perpustakaan pada jam operasional.",
  },
  {
    title: "Panduan Penjual Terverifikasi",
    desc: "Lengkapi profil toko di Dashboard dan verifikasi akun kampusmu untuk meningkatkan kepercayaan pembeli.",
  },
  {
    title: "Etika Menulis di Mading & Berita",
    desc: "Pastikan informasi akurat, tidak mengandung SARA/fitnah, dan sertakan sumber jika mengutip pengumuman resmi.",
  },
];

export default function PusatBantuanPage() {
  const [tab, setTab] = useState("FAQ");
  const [openIdx, setOpenIdx] = useState(0);
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketsError, setTicketsError] = useState("");

  // Ticket Form State
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ticketNotice, setTicketNotice] = useState("");
  const [ticketError, setTicketError] = useState("");
  const [form, setForm] = useState({
    category: "Transaksi & COD",
    subject: "",
    message: "",
    reporter_name: "",
    reporter_contact: "",
  });

  const loadTickets = useCallback(async () => {
    setLoadingTickets(true);
    setTicketsError("");
    try {
      const res = await fetch("/api/jelajahi/bantuan", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat riwayat tiket bantuan.");
      }
      if (Array.isArray(data.tickets)) {
        setTickets(data.tickets);
      }
    } catch (err) {
      setTicketsError(err instanceof Error ? err.message : "Gagal memuat riwayat tiket bantuan.");
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    if (!showTicketModal) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setShowTicketModal(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showTicketModal]);

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    setTicketError("");
    setTicketNotice("");
    if (!form.subject.trim() || !form.message.trim() || !form.reporter_contact.trim()) {
      setTicketError("Subjek, pesan aduan, dan kontak WA/Email wajib diisi.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/jelajahi/bantuan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ticket) {
        setTicketError(data.error || "Gagal membuat tiket bantuan.");
        return;
      }
      setTickets((prev) => [data.ticket, ...prev]);
      setTicketNotice(`Tiket berhasil dibuat dengan kode: ${data.ticket.ticket_code}`);
      setShowTicketModal(false);
      setTab("Aduan Saya");
      setForm({
        category: "Transaksi & COD",
        subject: "",
        message: "",
        reporter_name: "",
        reporter_contact: "",
      });
    } catch {
      setTicketError("Terjadi gangguan jaringan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] pb-28 lg:pb-16 font-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <Link
              href="/jelajahi"
              aria-label="Kembali ke Jelajahi"
              className="w-11 h-11 rounded-lg bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-ink)] flex items-center justify-center shrink-0 hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-[var(--text-ink)] tracking-[-0.02em]">
                Pusat Bantuan (Helpdesk)
              </h1>
              <p className="text-xs text-[var(--text-subtle)]">
                Temukan jawaban FAQ, panduan keamanan, atau kirim tiket bantuan terkait layanan Kampus Kita.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowTicketModal(true)}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">confirmation_number</span>
            <span>Kirim Tiket Aduan</span>
          </button>
        </div>

        {ticketNotice && (
          <div className="rounded-[18px] bg-[#134e35]/10 border border-[#134e35]/30 px-4 py-3 text-xs font-medium text-[#134e35] dark:text-[#34d399]">
            {ticketNotice}
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1.5">
          {["FAQ", "Panduan", "Aduan Saya"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`min-h-11 px-4 py-1.5 rounded-full text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] ${
                tab === t
                  ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                  : "bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] text-[var(--text-subtle)] hover:text-[var(--text-ink)]"
              }`}
            >
              {t}
              {t === "Aduan Saya" && tickets.length > 0 ? ` (${tickets.length})` : ""}
            </button>
          ))}
        </div>

        {/* Main 12-Col Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 Cols */}
          <div className="lg:col-span-8 space-y-3.5">
            {tab === "FAQ" && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[var(--text-ink)]">
                    Pertanyaan yang Sering Diajukan
                  </h2>
                  <span className="text-xs text-[var(--text-subtle)]">{FAQS.length} Topik</span>
                </div>
                <div className="space-y-2.5">
                  {FAQS.map((item, idx) => {
                    const isOpen = openIdx === idx;
                    return (
                      <div
                        key={item.q}
                        className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                          aria-expanded={isOpen}
                          className="w-full min-h-11 flex items-center justify-between text-left gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg"
                        >
                          <span className="text-xs sm:text-sm font-semibold text-[var(--text-ink)]">
                            {item.q}
                          </span>
                          <span className="material-symbols-outlined text-[#134e35] dark:text-[#34d399] text-[18px] shrink-0" aria-hidden="true">
                            {isOpen ? "expand_less" : "expand_more"}
                          </span>
                        </button>
                        {isOpen && (
                          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-hairline)] text-xs leading-relaxed text-[var(--text-subtle)]">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {tab === "Panduan" && (
              <div className="space-y-2.5">
                <h2 className="text-sm font-semibold text-[var(--text-ink)]">Panduan Penggunaan</h2>
                {GUIDES.map((g) => (
                  <div
                    key={g.title}
                    className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 space-y-1"
                  >
                    <h3 className="text-sm font-semibold text-[var(--text-ink)]">{g.title}</h3>
                    <p className="text-xs text-[var(--text-subtle)] leading-relaxed">{g.desc}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "Aduan Saya" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[var(--text-ink)]">Riwayat Tiket Aduan</h2>
                  <button
                    type="button"
                    onClick={() => setShowTicketModal(true)}
                    className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-[#134e35] dark:text-[#34d399] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg"
                  >
                    + Buat Tiket Baru
                  </button>
                </div>
                {loadingTickets ? (
                  <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-8 text-center text-xs text-[var(--text-subtle)]">
                    Memuat tiket bantuan...
                  </div>
                ) : ticketsError ? (
                  <div role="alert" className="bg-[var(--bg-surface-1)] border border-rose-500/30 rounded-[18px] p-8 text-center space-y-3">
                    <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">{ticketsError}</p>
                    <button
                      type="button"
                      onClick={loadTickets}
                      className="inline-flex min-h-11 items-center justify-center px-5 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
                    >
                      Coba Lagi
                    </button>
                  </div>
                ) : tickets.length === 0 ? (
                  <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-8 text-center space-y-2">
                    <span className="material-symbols-outlined text-[32px] text-[var(--text-subtle)]" aria-hidden="true">
                      confirmation_number
                    </span>
                    <p className="text-sm font-semibold text-[var(--text-ink)]">Belum ada tiket aduan</p>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Klik &ldquo;Kirim Tiket Aduan&rdquo; untuk mengirim pertanyaan atau laporan kendala ke tim Helpdesk.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {tickets.map((t) => (
                      <div
                        key={t.id}
                        className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#134e35] text-white text-[10px] font-mono font-bold">
                              {t.ticket_code}
                            </span>
                            <span className="text-[11px] font-medium text-[var(--text-subtle)]">
                              {t.category}
                            </span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] text-[10px] font-semibold uppercase text-[#134e35] dark:text-[#34d399]">
                            {t.status}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-[var(--text-ink)]">{t.subject}</h3>
                        <p className="text-xs text-[var(--text-subtle)] leading-relaxed">{t.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right 4 Cols */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] p-4 space-y-3">
              <h2 className="text-xs font-semibold text-[var(--text-ink)] flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#134e35] dark:text-[#34d399]" aria-hidden="true">
                  shield
                </span>
                Keamanan &amp; Mediasi
              </h2>
              <p className="text-xs text-[var(--text-subtle)] leading-relaxed">
                Jika menemukan indikasi penipuan atau kendala transaksi COD, buat tiket aduan dengan menyertakan tautan produk atau nomor penjual.
              </p>
              <Link
                href="/panduan-aman"
                className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[#134e35] dark:text-[#34d399] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] rounded-lg px-1"
              >
                <span>Baca Panduan Transaksi Aman</span>
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {/* Create Ticket Modal */}
      {showTicketModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kirim Tiket Bantuan"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setShowTicketModal(false)}
        >
          <form
            onSubmit={handleSubmitTicket}
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--bg-surface-1)] border border-[var(--border-hairline)] rounded-[18px] max-w-md w-full p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--text-ink)]">Kirim Tiket Bantuan</h3>
              <button
                type="button"
                onClick={() => setShowTicketModal(false)}
                aria-label="Tutup dialog tiket bantuan"
                className="min-w-11 min-h-11 flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label htmlFor="ticket-category" className="text-[11px] font-medium text-[var(--text-subtle)]">Kategori</label>
                <select
                  id="ticket-category"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-2.5 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
                >
                  <option value="Transaksi & COD">Transaksi &amp; COD</option>
                  <option value="Open PO">Open PO</option>
                  <option value="LINUSKU">LINUSKU</option>
                  <option value="Akun & Verifikasi">Akun &amp; Verifikasi</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="ticket-name" className="text-[11px] font-medium text-[var(--text-subtle)]">Nama</label>
                <input
                  id="ticket-name"
                  type="text"
                  value={form.reporter_name}
                  onChange={(e) => setForm((f) => ({ ...f, reporter_name: e.target.value }))}
                  placeholder="Nama lengkap"
                  className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="ticket-subject" className="text-[11px] font-medium text-[var(--text-subtle)]">Subjek Kendala</label>
              <input
                id="ticket-subject"
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder="Contoh: Kendala verifikasi akun toko"
                className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ticket-message" className="text-[11px] font-medium text-[var(--text-subtle)]">Detail Pesan</label>
              <textarea
                id="ticket-message"
                rows={3}
                required
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                placeholder="Jelaskan kendala atau pertanyaan secara rinci..."
                className="w-full rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ticket-contact" className="text-[11px] font-medium text-[var(--text-subtle)]">
                Kontak Balasan (WhatsApp / Email)
              </label>
              <input
                id="ticket-contact"
                type="text"
                required
                value={form.reporter_contact}
                onChange={(e) => setForm((f) => ({ ...f, reporter_contact: e.target.value }))}
                placeholder="0812xxxx atau email@students.usu.ac.id"
                className="w-full min-h-11 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399] focus:border-[#134e35] dark:focus:border-[#34d399]"
              />
            </div>

            {ticketError && <p className="text-xs text-rose-700 dark:text-rose-300">{ticketError}</p>}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowTicketModal(false)}
                className="min-h-11 px-4 py-2 rounded-full bg-[var(--bg-surface-2)] text-xs font-medium text-[var(--text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-11 px-5 py-2 rounded-full bg-[#134e35] hover:bg-[#0b3826] text-white text-xs font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134e35] dark:focus-visible:ring-[#34d399]"
              >
                {submitting ? "Mengirim..." : "Buat Tiket"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
