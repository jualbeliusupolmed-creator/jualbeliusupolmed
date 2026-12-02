"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Check, Sparkles, SlidersHorizontal, Save, Clock, MessageSquareText, Send } from "lucide-react";

const ROLE_OPTIONS = [
  { id: "jualan", label: "Jualan (Katalog)", desc: "Auto-post produk & jasa baru ke feed IG" },
  { id: "menfess", label: "Menfess", desc: "Kirim menfess anonim mahasiswa ke feed IG" },
  { id: "kabar_kampus", label: "Kabar Kampus", desc: "Publikasi info kampus, berita & agenda" },
  { id: "open_po", label: "Open PO", desc: "Auto-post batch Open PO baru ke feed IG" },
  { id: "wtb", label: "WTB (Dicari)", desc: "Auto-post permintaan barang (WTB) ke feed IG" },
];

const FEED_TABS = [
  { id: "jualan", label: "Feed Jualan" },
  { id: "menfess", label: "Feed Menfess" },
  { id: "kabar_kampus", label: "Feed Kabar Kampus" },
  { id: "open_po", label: "Feed Open PO" },
  { id: "wtb", label: "Feed WTB (Dicari)" },
];

function buildPreviewCaption(feedId, feed) {
  if (!feed) return "";
  if (feedId === "jualan") {
    return [
      feed.headerLabel ? `${feed.headerLabel}\n` : "",
      "Kalkulator Casio fx-991ID Plus",
      "",
      feed.includePrice !== false ? "Harga: Rp 220.000" : "",
      "Kategori: Elektronik",
      "Kondisi: Preloved",
      feed.includeLocation !== false ? "Lokasi: USU · Padang Bulan" : "",
      "\nMasih mulus, lengkap dengan kotak.",
      feed.includeLink !== false ? "\nLihat detail dan hubungi penjual:\nhttps://www.kampuskita.my.id/produk/..." : "",
      feed.hashtags ? `\n${feed.hashtags}` : "",
    ]
      .filter((line) => line !== "")
      .join("\n");
  }
  if (feedId === "open_po") {
    return [
      feed.headerLabel ? `${feed.headerLabel}\n` : "",
      "Dimsum Ayam Kampus — Batch Jumat",
      "",
      feed.includePrice !== false ? "Harga: Rp 18.000 / porsi" : "",
      "Kuota: 25 porsi",
      feed.includeLocation !== false ? "Lokasi Ambil: USU · Gerbang Utama" : "",
      "Tutup PO: 12 Des 18:00 WIB",
      feed.includeLink !== false ? "\nPesan & amankan kuota:\nhttps://www.kampuskita.my.id/open-po" : "",
      feed.hashtags ? `\n${feed.hashtags}` : "",
    ]
      .filter((line) => line !== "")
      .join("\n");
  }
  if (feedId === "wtb") {
    return [
      feed.headerLabel ? `${feed.headerLabel}\n` : "",
      "Dicari Kalkulator Ilmiah Casio fx-991ID",
      "",
      feed.includePrice !== false ? "Budget: Rp 180.000" : "",
      "Kategori: Elektronik",
      feed.includeLocation !== false ? "Lokasi: USU · Padang Bulan" : "",
      feed.includeLink !== false ? "\nPunya barangnya? Tawarkan di:\nhttps://www.kampuskita.my.id/dicari" : "",
      feed.hashtags ? `\n${feed.hashtags}` : "",
    ]
      .filter((line) => line !== "")
      .join("\n");
  }
  const heading = feed.headerLabel || (feedId === "kabar_kampus" ? "KABAR KAMPUS" : "MENFESS USU POLMED");
  return [
    heading,
    "",
    feedId === "kabar_kampus" ? "Beasiswa Unggulan dibuka sampai akhir bulan ini!\n" : "Salam kenal anak Teknik 2024 yang sering di kantin siang tadi!",
    feed.includeSender !== false ? `— ${feedId === "kabar_kampus" ? "Redaksi" : "Anonim"} · USU` : "",
    feed.includeLink ? "\nBaca selengkapnya di https://www.kampuskita.my.id/mading" : "",
    feed.hashtags ? `\n${feed.hashtags}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

export default function InstagramRoutingSetupPanel({ accounts = [], initialRouting = null, onSaved }) {
  const [routing, setRouting] = useState(
    initialRouting || {
      accounts: {},
      feeds: {
        jualan: { autoPublish: true, headerLabel: "", includePrice: true, includeLocation: true, includeLink: true, hashtags: "#JualBeliUSU #POLMED #MarketplaceKampus", minPrice: 0, requirePhoto: false, excludedCategories: [] },
        menfess: { autoPublish: true, headerLabel: "MENFESS USU POLMED", includeSender: true, includeLink: false, hashtags: "#USU #POLMED #MenfessUSU" },
        kabar_kampus: { autoPublish: true, headerLabel: "KABAR KAMPUS", includeSender: true, includeLink: true, hashtags: "#KabarKampus #USU #POLMED" },
        open_po: { autoPublish: true, headerLabel: "OPEN PO KAMPUS", includePrice: true, includeLocation: true, includeLink: true, hashtags: "#OpenPOKampus #USU #POLMED #KampusKita" },
        wtb: { autoPublish: true, headerLabel: "DICARI (WTB)", includePrice: true, includeLocation: true, includeLink: true, hashtags: "#DicariUSU #WTBKampus #KampusKita" },
      },
      quietHours: { enabled: false, startHour: 7, endHour: 22 },
      alertOnFailure: true,
      commentAutoReply: {
        enabled: false,
        keywords: ["mau", "harga", "link", "beli"],
        replyText: "Cek detail & chat penjual langsung di https://www.kampuskita.my.id atau DM kami ya!",
      },
    }
  );
  const [activeFeedTab, setActiveFeedTab] = useState("jualan");
  const [saving, setSaving] = useState(false);
  const [testAccountId, setTestAccountId] = useState("");
  const [testingPublish, setTestingPublish] = useState(false);

  useEffect(() => {
    if (initialRouting) setRouting(initialRouting);
  }, [initialRouting]);

  const igAccounts = accounts.filter((acc) => acc.provider === "instagram");
  const connectedIgAccounts = igAccounts.filter((acc) => acc.status === "connected" || acc.has_access_token);
  const currentFeed = routing.feeds?.[activeFeedTab] || {};
  const quietHours = routing.quietHours || { enabled: false, startHour: 7, endHour: 22 };
  const commentAutoReply = routing.commentAutoReply || { enabled: false, keywords: [], replyText: "" };

  useEffect(() => {
    if (!testAccountId && connectedIgAccounts.length > 0) {
      setTestAccountId(connectedIgAccounts[0].id);
    }
  }, [connectedIgAccounts, testAccountId]);

  const toggleRole = (accountId, roleId) => {
    setRouting((prev) => {
      const existing = prev.accounts?.[accountId] || { roles: [], scopeMode: "matched_campus", enabled: true };
      const hasRole = existing.roles.includes(roleId);
      const nextRoles = hasRole ? existing.roles.filter((r) => r !== roleId) : [...existing.roles, roleId];
      return {
        ...prev,
        accounts: {
          ...prev.accounts,
          [accountId]: { ...existing, roles: nextRoles },
        },
      };
    });
  };

  const updateAccountSetting = (accountId, patch) => {
    setRouting((prev) => {
      const existing = prev.accounts?.[accountId] || { roles: [], scopeMode: "matched_campus", enabled: true };
      return {
        ...prev,
        accounts: {
          ...prev.accounts,
          [accountId]: { ...existing, ...patch },
        },
      };
    });
  };

  const updateFeedSetting = (feedId, patch) => {
    setRouting((prev) => ({
      ...prev,
      feeds: {
        ...prev.feeds,
        [feedId]: { ...(prev.feeds?.[feedId] || {}), ...patch },
      },
    }));
  };

  const updateQuietHours = (patch) => {
    setRouting((prev) => ({
      ...prev,
      quietHours: {
        ...(prev.quietHours || { enabled: false, startHour: 7, endHour: 22 }),
        ...patch,
      },
    }));
  };

  const updateCommentAutoReply = (patch) => {
    setRouting((prev) => ({
      ...prev,
      commentAutoReply: {
        ...(prev.commentAutoReply || { enabled: false, keywords: [], replyText: "" }),
        ...patch,
      },
    }));
  };

  const handleTestPublish = async () => {
    if (!testAccountId) {
      toast.error("Pilih akun Instagram yang sudah terhubung terlebih dahulu.");
      return;
    }
    setTestingPublish(true);
    try {
      const res = await fetch("/api/admin/social/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_feed_publish",
          accountId: testAccountId,
          feedRole: activeFeedTab,
          dryRun: false,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Gagal mengirim tes postingan ke Instagram.");
        return;
      }
      toast.success(`Berhasil terbit ke Instagram! (Media ID: ${json.mediaId || "OK"})`);
    } catch {
      toast.error("Gagal menghubungi server untuk tes kirim IG.");
    } finally {
      setTestingPublish(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/social/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_instagram_routing", routing }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Gagal menyimpan routing & setup feed Instagram.");
        return;
      }
      if (json.instagramRouting) setRouting(json.instagramRouting);
      toast.success("Routing akun & setup feed Instagram berhasil disimpan!");
      if (onSaved) onSaved(json.instagramRouting);
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Save Action */}
      <div className="flex flex-col gap-3 rounded-[18px] border border-[#e0e0e0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#134e35]">
            Routing Multi-Akun & Setup Feed
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-[#1d1d1f]">
            Atur Fungsi Setiap Akun Instagram (Khusus atau Kombinasi)
          </h2>
          <p className="mt-1 text-xs text-[#6e6e73]">
            Satu akun IG bisa menangani 1 fungsi saja atau kombinasi (mis. Jualan + Menfess + Kabar Kampus). Beberapa akun IG juga bisa berbagi fungsi yang sama per kampus.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#134e35] px-5 text-sm font-semibold text-white transition hover:bg-[#0b3826] disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? "Menyimpan..." : "Simpan Routing & Feed"}
        </button>
      </div>

      {/* Matrix Akun Instagram -> Fungsi */}
      <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#134e35]" aria-hidden="true" />
          <h3 className="text-sm font-bold text-[#1d1d1f]">
            Pemetaan Akun Instagram ({igAccounts.length} akun terdaftar)
          </h3>
        </div>

        {igAccounts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#d2d2d7] bg-[#f5f5f7] p-6 text-center text-xs text-[#6e6e73]">
            Belum ada akun Instagram terdaftar. Tambahkan atau hubungkan akun di tab <strong>Semua Akun Sosmed</strong> terlebih dahulu.
          </div>
        ) : (
          <div className="space-y-3">
            {igAccounts.map((acc) => {
              const cfg = routing.accounts?.[acc.id] || { roles: [], scopeMode: "matched_campus", enabled: true };
              const scopeName = acc.scope_type === "province"
                ? `Provinsi ${acc.provinces?.name || acc.scope_id || ""}`
                : `${acc.universities?.code || acc.scope_id || "Kampus"}`;
              const ready = acc.status === "connected" || acc.has_access_token;

              return (
                <div
                  key={acc.id}
                  className="flex flex-col gap-4 rounded-xl border border-[#e0e0e0] bg-[#fafafc] p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#1d1d1f]">@{String(acc.handle || "").replace(/^@/, "")}</span>
                      <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[11px] font-medium text-[#333333] border border-[#e0e0e0]">
                        {scopeName}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          ready ? "bg-emerald-50 text-[#134e35]" : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {ready ? "Terhubung" : "Belum Terhubung"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6e6e73]">
                      {cfg.roles.length === 0
                        ? "Belum ada fungsi aktif — pilih minimal 1 fungsi di sebelah kanan."
                        : `Aktif untuk: ${cfg.roles.map((r) => ROLE_OPTIONS.find((o) => o.id === r)?.label || r).join(" + ")}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {ROLE_OPTIONS.map((role) => {
                      const active = cfg.roles.includes(role.id);
                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => toggleRole(acc.id, role.id)}
                          aria-pressed={active}
                          className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
                            active
                              ? "border-[#1d1d1f] bg-[#1d1d1f] text-white"
                              : "border-[#d2d2d7] bg-white text-[#1d1d1f] hover:border-[#134e35]"
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          {role.label}
                        </button>
                      );
                    })}

                    <select
                      aria-label={`Cakupan kampus untuk ${acc.handle}`}
                      value={cfg.scopeMode || "matched_campus"}
                      onChange={(e) => updateAccountSetting(acc.id, { scopeMode: e.target.value })}
                      className="min-h-11 rounded-lg border border-[#d2d2d7] bg-white px-3 text-xs font-medium text-[#1d1d1f]"
                    >
                      <option value="matched_campus">Hanya Kampus/Wilayah Ini</option>
                      <option value="all">Semua Kampus (Nasional)</option>
                    </select>

                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#e0e0e0] bg-white px-3 text-xs font-medium text-[#1d1d1f]">
                      <input
                        type="checkbox"
                        checked={cfg.enabled !== false}
                        onChange={(e) => updateAccountSetting(acc.id, { enabled: e.target.checked })}
                        className="h-4 w-4 accent-[#134e35]"
                      />
                      Aktif
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Setup Feed Template & Preview */}
      <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#134e35]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-[#1d1d1f]">Setup Format Feed & Caption Otomatis</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {FEED_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFeedTab(tab.id)}
                className={`min-h-11 rounded-full px-4 text-xs font-semibold transition ${
                  activeFeedTab === tab.id
                    ? "bg-[#1d1d1f] text-white"
                    : "border border-[#d2d2d7] bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-xl border border-[#e0e0e0] bg-[#fafafc] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[#1d1d1f]">Aktifkan Auto-Publish Feed</p>
                <p className="text-xs text-[#6e6e73]">Konten baru langsung masuk antrean terbit ke akun IG yang ditugaskan.</p>
              </div>
              <input
                type="checkbox"
                checked={currentFeed.autoPublish !== false}
                onChange={(e) => updateFeedSetting(activeFeedTab, { autoPublish: e.target.checked })}
                className="h-5 w-5 accent-[#134e35]"
              />
            </label>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1d1d1f]">
                Header / Judul Pembuka Caption
              </label>
              <input
                type="text"
                value={currentFeed.headerLabel || ""}
                onChange={(e) => updateFeedSetting(activeFeedTab, { headerLabel: e.target.value })}
                placeholder={activeFeedTab === "jualan" ? "Opsional, mis. [KATALOG KAMPUS]" : "MENFESS USU POLMED"}
                className="min-h-11 w-full rounded-lg border border-[#d2d2d7] bg-[#f5f5f7] px-3 text-sm text-[#1d1d1f] focus:border-[#134e35] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1d1d1f]">
                Hashtag Default Feed
              </label>
              <textarea
                rows={2}
                value={currentFeed.hashtags || ""}
                onChange={(e) => updateFeedSetting(activeFeedTab, { hashtags: e.target.value })}
                placeholder="#JualBeliUSU #POLMED #KampusKita"
                className="w-full rounded-lg border border-[#d2d2d7] bg-[#f5f5f7] p-3 text-sm text-[#1d1d1f] focus:border-[#134e35] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              {activeFeedTab === "jualan" || activeFeedTab === "open_po" || activeFeedTab === "wtb" ? (
                <>
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#e0e0e0] px-3 text-xs font-medium text-[#1d1d1f]">
                    <input
                      type="checkbox"
                      checked={currentFeed.includePrice !== false}
                      onChange={(e) => updateFeedSetting(activeFeedTab, { includePrice: e.target.checked })}
                      className="h-4 w-4 accent-[#134e35]"
                    />
                    {activeFeedTab === "wtb" ? "Tampilkan Budget" : "Tampilkan Harga"}
                  </label>
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#e0e0e0] px-3 text-xs font-medium text-[#1d1d1f]">
                    <input
                      type="checkbox"
                      checked={currentFeed.includeLocation !== false}
                      onChange={(e) => updateFeedSetting(activeFeedTab, { includeLocation: e.target.checked })}
                      className="h-4 w-4 accent-[#134e35]"
                    />
                    Tampilkan Lokasi
                  </label>
                </>
              ) : (
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#e0e0e0] px-3 text-xs font-medium text-[#1d1d1f]">
                  <input
                    type="checkbox"
                    checked={currentFeed.includeSender !== false}
                    onChange={(e) => updateFeedSetting(activeFeedTab, { includeSender: e.target.checked })}
                    className="h-4 w-4 accent-[#134e35]"
                  />
                  Tampilkan Pengirim / Fakultas
                </label>
              )}

              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#e0e0e0] px-3 text-xs font-medium text-[#1d1d1f]">
                <input
                  type="checkbox"
                  checked={Boolean(currentFeed.includeLink)}
                  onChange={(e) => updateFeedSetting(activeFeedTab, { includeLink: e.target.checked })}
                  className="h-4 w-4 accent-[#134e35]"
                />
                Sertakan Link KampusKita
              </label>
            </div>

            {activeFeedTab === "jualan" && (
              <div className="space-y-3 rounded-xl border border-[#e0e0e0] bg-[#fafafc] p-4">
                <p className="text-xs font-bold text-[#1d1d1f]">Filter Feed Jualan</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#1d1d1f]">
                      Harga Minimum (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={currentFeed.minPrice ?? 0}
                      onChange={(e) => updateFeedSetting("jualan", { minPrice: Math.max(0, Number(e.target.value) || 0) })}
                      className="min-h-11 w-full rounded-lg border border-[#d2d2d7] bg-white px-3 text-sm text-[#1d1d1f] focus:border-[#134e35] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg border border-[#e0e0e0] bg-white px-3 text-xs font-medium text-[#1d1d1f]">
                      <input
                        type="checkbox"
                        checked={Boolean(currentFeed.requirePhoto)}
                        onChange={(e) => updateFeedSetting("jualan", { requirePhoto: e.target.checked })}
                        className="h-4 w-4 accent-[#134e35]"
                      />
                      Wajib ada foto produk
                    </label>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1d1d1f]">
                    Kecualikan Kategori (pisahkan dengan koma)
                  </label>
                  <input
                    type="text"
                    value={Array.isArray(currentFeed.excludedCategories) ? currentFeed.excludedCategories.join(", ") : ""}
                    onChange={(e) =>
                      updateFeedSetting("jualan", {
                        excludedCategories: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Contoh: Jasa, Lainnya"
                    className="min-h-11 w-full rounded-lg border border-[#d2d2d7] bg-white px-3 text-sm text-[#1d1d1f] focus:border-[#134e35] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Live Caption Preview + Tes Kirim ke IG */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#e0e0e0] bg-[#f5f5f7] p-4">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                Preview Caption Feed ({FEED_TABS.find((t) => t.id === activeFeedTab)?.label})
              </p>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#1d1d1f]">
                {buildPreviewCaption(activeFeedTab, currentFeed)}
              </pre>
            </div>

            <div className="border-t border-[#e0e0e0] pt-3">
              <p className="mb-2 text-xs font-semibold text-[#1d1d1f]">Tes Kirim ke IG</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  aria-label="Pilih akun Instagram untuk tes kirim"
                  value={testAccountId}
                  onChange={(e) => setTestAccountId(e.target.value)}
                  disabled={connectedIgAccounts.length === 0}
                  className="min-h-11 flex-1 rounded-lg border border-[#d2d2d7] bg-white px-3 text-xs font-medium text-[#1d1d1f] disabled:opacity-60"
                >
                  {connectedIgAccounts.length === 0 ? (
                    <option value="">Belum ada akun IG terhubung</option>
                  ) : (
                    connectedIgAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        @{String(acc.handle || "").replace(/^@/, "")}
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  onClick={handleTestPublish}
                  disabled={testingPublish || !testAccountId}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#1d1d1f] px-4 text-xs font-semibold text-white transition hover:bg-[#333333] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  {testingPublish ? "Mengirim..." : "Tes Kirim ke IG"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Jam Tayang (Quiet Hours) & Alert WA Admin */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#134e35]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-[#1d1d1f]">Jam Tayang (Quiet Hours) & Alert</h3>
          </div>

          <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-xl border border-[#e0e0e0] bg-[#fafafc] px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-[#1d1d1f]">Batasi Jam Tayang Aktif (WIB)</p>
              <p className="text-xs text-[#6e6e73]">Antrean di luar jam aktif ditunda otomatis ke jam mulai berikutnya.</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(quietHours.enabled)}
              onChange={(e) => updateQuietHours({ enabled: e.target.checked })}
              className="h-5 w-5 accent-[#134e35]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">Jam Mulai (WIB)</label>
              <input
                type="number"
                min={0}
                max={23}
                value={quietHours.startHour ?? 7}
                onChange={(e) => updateQuietHours({ startHour: Math.max(0, Math.min(23, Number(e.target.value) || 0)) })}
                className="min-h-11 w-full rounded-lg border border-[#d2d2d7] bg-[#f5f5f7] px-3 text-sm text-[#1d1d1f] focus:border-[#134e35] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">Jam Selesai (WIB)</label>
              <input
                type="number"
                min={0}
                max={23}
                value={quietHours.endHour ?? 22}
                onChange={(e) => updateQuietHours({ endHour: Math.max(0, Math.min(23, Number(e.target.value) || 0)) })}
                className="min-h-11 w-full rounded-lg border border-[#d2d2d7] bg-[#f5f5f7] px-3 text-sm text-[#1d1d1f] focus:border-[#134e35] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-xl border border-[#e0e0e0] bg-[#fafafc] px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-[#1d1d1f]">Alert WA Admin jika Gagal</p>
              <p className="text-xs text-[#6e6e73]">Kirim notifikasi WhatsApp ke admin jika auto-post gagal setelah 3 percobaan.</p>
            </div>
            <input
              type="checkbox"
              checked={routing.alertOnFailure !== false}
              onChange={(e) => setRouting((prev) => ({ ...prev, alertOnFailure: e.target.checked }))}
              className="h-5 w-5 accent-[#134e35]"
            />
          </label>
        </div>

        {/* Auto-Reply Komentar IG */}
        <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-[#134e35]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-[#1d1d1f]">Auto-Reply Komentar IG</h3>
          </div>

          <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-xl border border-[#e0e0e0] bg-[#fafafc] px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-[#1d1d1f]">Aktifkan Auto-Reply Komentar</p>
              <p className="text-xs text-[#6e6e73]">Balas otomatis komentar yang mengandung kata kunci tertentu.</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(commentAutoReply.enabled)}
              onChange={(e) => updateCommentAutoReply({ enabled: e.target.checked })}
              className="h-5 w-5 accent-[#134e35]"
            />
          </label>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1d1d1f]">
              Kata Kunci Pemicu (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={Array.isArray(commentAutoReply.keywords) ? commentAutoReply.keywords.join(", ") : ""}
              onChange={(e) =>
                updateCommentAutoReply({
                  keywords: e.target.value
                    .split(",")
                    .map((k) => k.trim().toLowerCase())
                    .filter(Boolean),
                })
              }
              placeholder="mau, harga, link, beli"
              className="min-h-11 w-full rounded-lg border border-[#d2d2d7] bg-[#f5f5f7] px-3 text-sm text-[#1d1d1f] focus:border-[#134e35] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1d1d1f]">
              Teks Balasan Otomatis
            </label>
            <textarea
              rows={3}
              value={commentAutoReply.replyText || ""}
              onChange={(e) => updateCommentAutoReply({ replyText: e.target.value })}
              placeholder="Cek detail & chat penjual langsung di https://www.kampuskita.my.id atau DM kami ya!"
              className="w-full rounded-lg border border-[#d2d2d7] bg-[#f5f5f7] p-3 text-sm text-[#1d1d1f] focus:border-[#134e35] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
