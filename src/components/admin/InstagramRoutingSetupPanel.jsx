"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Check, Sparkles, SlidersHorizontal, Save } from "lucide-react";

const ROLE_OPTIONS = [
  { id: "jualan", label: "Jualan (Katalog)", desc: "Auto-post produk & jasa baru ke feed IG" },
  { id: "menfess", label: "Menfess", desc: "Kirim menfess anonim mahasiswa ke feed IG" },
  { id: "kabar_kampus", label: "Kabar Kampus", desc: "Publikasi info kampus, berita & agenda" },
];

const FEED_TABS = [
  { id: "jualan", label: "Feed Jualan" },
  { id: "menfess", label: "Feed Menfess" },
  { id: "kabar_kampus", label: "Feed Kabar Kampus" },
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
        jualan: { autoPublish: true, headerLabel: "", includePrice: true, includeLocation: true, includeLink: true, hashtags: "#JualBeliUSU #POLMED #MarketplaceKampus" },
        menfess: { autoPublish: true, headerLabel: "MENFESS USU POLMED", includeSender: true, includeLink: false, hashtags: "#USU #POLMED #MenfessUSU" },
        kabar_kampus: { autoPublish: true, headerLabel: "KABAR KAMPUS", includeSender: true, includeLink: true, hashtags: "#KabarKampus #USU #POLMED" },
      },
    }
  );
  const [activeFeedTab, setActiveFeedTab] = useState("jualan");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialRouting) setRouting(initialRouting);
  }, [initialRouting]);

  const igAccounts = accounts.filter((acc) => acc.provider === "instagram");
  const currentFeed = routing.feeds?.[activeFeedTab] || {};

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
              {activeFeedTab === "jualan" ? (
                <>
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#e0e0e0] px-3 text-xs font-medium text-[#1d1d1f]">
                    <input
                      type="checkbox"
                      checked={currentFeed.includePrice !== false}
                      onChange={(e) => updateFeedSetting(activeFeedTab, { includePrice: e.target.checked })}
                      className="h-4 w-4 accent-[#134e35]"
                    />
                    Tampilkan Harga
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
          </div>

          {/* Live Caption Preview */}
          <div className="rounded-xl border border-[#e0e0e0] bg-[#f5f5f7] p-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
              Preview Caption Feed ({FEED_TABS.find((t) => t.id === activeFeedTab)?.label})
            </p>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#1d1d1f]">
              {buildPreviewCaption(activeFeedTab, currentFeed)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
