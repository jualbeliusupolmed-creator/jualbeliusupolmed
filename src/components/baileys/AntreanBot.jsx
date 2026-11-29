"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/Icons";

/*
 * Antrean yang tersimpan DI DALAM bot (outbox.json), bukan di wa_outbox.
 *
 * Kenapa ada dua daftar di satu halaman: keduanya berisi pesan yang belum
 * sampai, tapi berhenti di tempat yang berbeda.
 *
 *   wa_outbox (bawahnya) → situs GAGAL menitipkan pesannya ke bot: VPS mati,
 *   nginx tumbang. Situs tahu, karena permintaannya sendiri yang ditolak.
 *
 *   outbox.json (di sini) → bot HIDUP tapi WhatsApp-nya putus. Bot menerima
 *   pesannya, menyimpannya, dan menjawab "ok" dengan jujur. Situs tidak punya
 *   alasan untuk menampung apa pun, jadi wa_outbox tetap KOSONG.
 *
 * Sebelum ini panel cuma memperlihatkan yang pertama — dan yang kedua justru
 * keadaan yang lebih sering terjadi. 21 Agustus 2026 enam notifikasi iklan
 * "Cimory" duduk di sini sementara panel memajang "semua sudah sampai".
 */

const proxy = (endpoint) => `/api/admin/baileys?endpoint=${encodeURIComponent(endpoint)}&_t=${Date.now()}`;

export function AntreanBot() {
  const [data, setData] = useState(null);
  const [galat, setGalat] = useState(null);
  const [muat, setMuat] = useState(true);
  const [sibuk, setSibuk] = useState(null);

  const ambil = useCallback(async () => {
    setMuat(true);
    try {
      const r = await fetch(proxy("antrean/lokal"), { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (r.status === 404) {
          setGalat("Fitur antrean lokal belum aktif di bot WhatsApp (perlu sinkronisasi & restart bot di VPS).");
        } else if (r.status === 503 || r.status === 502) {
          setGalat(j.error || "Bot WhatsApp sedang tidak terhubung / server VPS offline.");
        } else {
          setGalat(j.error || `Koneksi bot merespons HTTP ${r.status}`);
        }
        setData(null);
      } else {
        setGalat(null);
        setData(j);
      }
    } catch (e) {
      setGalat(`Tidak dapat menghubungi Bot WhatsApp: ${e.message}`);
    } finally {
      setMuat(false);
    }
  }, []);

  useEffect(() => { ambil(); }, [ambil]);

  async function aksi(badan, tanda) {
    setSibuk(tanda);
    try {
      const r = await fetch(proxy("antrean/lokal"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(badan),
      });
      const j = await r.json();
      if (!r.ok) setGalat(j.error || `HTTP ${r.status}`);
      await ambil();
    } catch (e) {
      setGalat(e.message);
    } finally {
      setSibuk(null);
    }
  }

  const sisaUmur = (kedaluwarsa) => {
    if (!kedaluwarsa) return "";
    const ms = kedaluwarsa - Date.now();
    if (ms <= 0) return "kedaluwarsa";
    const jam = Math.floor(ms / 3600000);
    if (jam >= 24) return `sisa ${Math.floor(jam / 24)} hari`;
    if (jam >= 1) return `sisa ${jam} jam`;
    return `sisa ${Math.max(1, Math.round(ms / 60000))} menit`;
  };

  const jumlah = data?.tertunda || 0;
  const dibuang = data?.dibuang || [];

  return (
    <section className="g-card">
      <div className="g-card-head">
        <div className="min-w-0">
          <h2 className="g-card-title">Antrean di dalam bot</h2>
          <p className="g-card-desc">
            Pesan yang sudah diterima bot tapi belum bisa dikirim karena WhatsApp terputus.
            Berangkat <b>otomatis</b> begitu tersambung (tidak perlu ditekan manual).
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className={`g-badge${jumlah ? " is-warn" : " is-ok"}`}>
            {jumlah} user · {data?.broadcastTertunda || 0} broadcast
          </span>
          <button
            onClick={() => {
              if (!confirm("Hapus SEMUA antrean (User + Broadcast)?")) return;
              aksi({ hapus_semua: true }, "semua");
            }}
            disabled={sibuk !== null || (jumlah === 0 && !data?.broadcastTertunda)}
            className="g-btn g-btn-sm bg-rose-600 hover:bg-rose-700 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 active:scale-[0.98] disabled:opacity-50"
          >
            {sibuk === "semua" ? "Menghapus…" : "Hapus Semua"}
          </button>
          <button onClick={ambil} disabled={muat} className="g-btn g-btn-sm g-btn-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 active:scale-[0.98]">
            {muat ? "Memuat…" : "Muat ulang"}
          </button>
        </div>
      </div>

      <div className="g-card-pad">
        {galat ? <div className="g-notice is-bad mb-4">{galat}</div> : null}

        {data && !data.siap ? (
          <div className="g-notice is-warn mb-4">
            <div>
              <b>{data.sebab || "WhatsApp belum tersambung."}</b>
              <p className="mt-1">Pesan di bawah tetap tersimpan di server bot dan berangkat sendiri begitu tersambung.</p>
            </div>
          </div>
        ) : null}

        {data && data.siap && (jumlah > 0 || data?.broadcastTertunda > 0) ? (
          <div className="g-notice mb-4">
            WhatsApp tersambung: {jumlah > 0 ? `${jumlah} pesan user diproses prioritas.` : `${data?.broadcastTertunda} broadcast berjalan di latar belakang.`}
          </div>
        ) : null}

        {/* ── Sub-Bagian 1: Pesan Pengguna VIP ───────────────────────── */}
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Icon.MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Pesan Pengguna &amp; Transaksional ({jumlah})</span>
            </h3>
            {jumlah > 0 && (
              <button
                onClick={() => {
                  if (!confirm("Kosongkan antrean pesan user/pelanggan?")) return;
                  aksi({ hapus_user: true }, "user");
                }}
                disabled={sibuk !== null}
                className="g-btn g-btn-sm g-btn-text text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 active:scale-[0.98]"
              >
                {sibuk === "user" ? "Mengosongkan…" : "Kosongkan Pesan User"}
              </button>
            )}
          </div>

          {jumlah === 0 && (
            <p className="text-xs text-slate-600 dark:text-slate-300">Tidak ada pesan pengguna yang menunggu.</p>
          )}

          <div className="space-y-3">
            {(data?.items || []).map((it) => (
              <div key={it.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-white dark:bg-slate-900/60 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-medium">{it.jid}</span>
                  <span className={`g-badge${it.grup ? " is-info" : ""}`}>{it.grup ? "grup" : "pribadi"}</span>
                  <span className="g-badge is-ok">user VIP</span>
                  {it.url ? <span className="g-badge">bergambar</span> : null}
                  {it.percobaan ? <span className="g-badge is-warn">{it.percobaan}× dicoba</span> : null}
                  <span className="ml-auto text-xs text-slate-600 dark:text-slate-300 dark:text-slate-500">
                    {it.ts ? new Date(it.ts).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}
                    {" · "}
                    {sisaUmur(it.kedaluwarsa)}
                  </span>
                </div>
                <pre className="g-pre">{it.message}</pre>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  {(() => {
                    const cleanPhone = String(it.jid || "").replace(/@s\.whatsapp\.net|@g\.us/g, "").replace(/\D/g, "");
                    const waPhone = cleanPhone.startsWith("0") ? "62" + cleanPhone.slice(1) : cleanPhone;
                    if (!waPhone || waPhone.length < 5 || it.grup) return <span />;
                    const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(it.message || "")}`;
                    return (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="g-btn g-btn-sm bg-emerald-700 hover:bg-emerald-800 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 active:scale-[0.98]"
                        title="Buka WhatsApp untuk kirim manual"
                      >
                        Chat WA Manual ↗
                      </a>
                    );
                  })()}

                  <button
                    onClick={() => aksi({ hapus: it.id }, it.id)}
                    disabled={sibuk !== null}
                    className="g-btn g-btn-sm g-btn-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 active:scale-[0.98]"
                  >
                    {sibuk === it.id ? "Menghapus…" : "Hapus"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Sub-Bagian 2: Broadcast Massal ────────────────────────── */}
        <div className="mb-6 border-t pt-4 border-slate-200 dark:border-slate-800">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Icon.Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Siaran Massal &amp; Broadcast ({data?.broadcastTertunda || 0})</span>
            </h3>
            {(data?.broadcastTertunda > 0 || data?.broadcastAktif) && (
              <button
                onClick={() => {
                  if (!confirm("Batalkan siaran dan kosongkan antrean broadcast?")) return;
                  aksi({ hapus_broadcast: true }, "bc");
                }}
                disabled={sibuk !== null}
                className="g-btn g-btn-sm bg-rose-600 hover:bg-rose-700 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 active:scale-[0.98]"
              >
                {sibuk === "bc" ? "Membatalkan…" : "Batalkan Broadcast"}
              </button>
            )}
          </div>
          <p className="g-card-desc mb-3">
            Pesan broadcast berjalan dengan jeda anti-ban Meta. Bot otomatis memprioritaskan pesan pelanggan jika ada yang masuk.
          </p>

          {(!data?.broadcastItems || data.broadcastItems.length === 0) && (
            <p className="text-xs text-slate-600 dark:text-slate-300">Tidak ada broadcast yang sedang berjalan.</p>
          )}

          <div className="space-y-3">
            {(data?.broadcastItems || []).map((it) => (
              <div key={it.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-white dark:bg-slate-900/60 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-medium">{it.jid}</span>
                  <span className={`g-badge${it.grup ? " is-info" : ""}`}>{it.grup ? "grup" : "pribadi"}</span>
                  <span className="g-badge is-warn">broadcast</span>
                  {it.percobaan ? <span className="g-badge is-warn">{it.percobaan}× dicoba</span> : null}
                  <span className="ml-auto text-xs text-slate-600 dark:text-slate-300 dark:text-slate-500">
                    jeda {it.delayMs / 1000}s
                  </span>
                </div>
                <pre className="g-pre">{it.message}</pre>
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={() => aksi({ hapus: it.id }, it.id)}
                    disabled={sibuk !== null}
                    className="g-btn g-btn-sm g-btn-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 active:scale-[0.98]"
                  >
                    {sibuk === it.id ? "Menghapus…" : "Hapus"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/*
          Bukan antrean: pesan yang sudah TIDAK akan berangkat sendiri karena
          kedaluwarsa (72 jam) atau gagal tiga kali berturut-turut.
        */}
        {dibuang.length > 0 && (
          <div className="mt-6 border-t pt-5 border-slate-200 dark:border-slate-800">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="g-card-title">Dibuang bot ({data?.dibuangTotal || dibuang.length})</h3>
              <button
                onClick={() => aksi({ bersihkan_catatan: true }, "bersih")}
                disabled={sibuk !== null}
                className="g-btn g-btn-sm g-btn-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 active:scale-[0.98]"
              >
                Bersihkan catatan
              </button>
            </div>
            <p className="g-card-desc mb-3">
              Kedaluwarsa setelah menunggu 72 jam, atau gagal tiga kali berturut-turut.
              Catatan disimpan 14 hari. <b>Kirim ulang</b> memasukkannya kembali sebagai pesan baru (periksa dulu apakah isinya masih pantas dikirim).
            </p>
            <div className="space-y-3">
              {dibuang.map((d) => (
                <div key={d.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-white dark:bg-slate-900/60 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-medium">{d.jid}</span>
                    <span className="g-badge is-bad">dibuang</span>
                    <span className="ml-auto text-xs text-slate-600 dark:text-slate-300 dark:text-slate-500">
                      {d.dibuangAt ? new Date(d.dibuangAt).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}
                    </span>
                  </div>
                  <pre className="g-pre">{d.message}</pre>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="flex-1 text-xs text-rose-600">{d.sebab}</span>
                    <button
                      onClick={() => aksi({ ulang: d.id }, d.id)}
                      disabled={sibuk !== null}
                      className="g-btn g-btn-sm g-btn-outlined focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 active:scale-[0.98]"
                    >
                      {sibuk === d.id ? "Memproses…" : "Kirim ulang"}
                    </button>
                    <button
                      onClick={() => aksi({ hapus_catatan: d.id }, d.id)}
                      disabled={sibuk !== null}
                      className="g-btn g-btn-sm g-btn-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 active:scale-[0.98]"
                    >
                      Lupakan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
