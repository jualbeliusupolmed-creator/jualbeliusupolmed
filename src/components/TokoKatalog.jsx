"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";

/*
 * Katalog satu toko: pencarian + saringan kategori, dikerjakan di peramban.
 *
 * Kenapa di peramban dan bukan lewat server: seluruh isi toko sudah ikut
 * terkirim bersama halamannya (satu penjual, bukan seluruh marketplace), jadi
 * menyaringnya di sini instan dan tidak menambah satu pun permintaan. Kalau
 * suatu hari ada toko dengan ratusan barang, saringannya yang pindah ke server,
 * bukan halamannya yang dipecah.
 *
 * Chip kategori hanya muncul kalau tokonya memang punya lebih dari satu
 * kategori — saringan dengan satu pilihan cuma perabot yang tidak menyaring apa
 * pun.
 */
export default function TokoKatalog({ listings, warna }) {
  const [q, setQ] = useState("");
  const [kategori, setKategori] = useState("Semua");
  const [urut, setUrut] = useState("baru");

  const kategoriAda = useMemo(() => {
    const set = new Set(listings.map((l) => l.category).filter(Boolean));
    return set.size > 1 ? ["Semua", ...[...set].sort()] : [];
  }, [listings]);

  const tampil = useMemo(() => {
    const s = q.trim().toLowerCase();
    const hasil = listings.filter((l) => {
      if (kategori !== "Semua" && l.category !== kategori) return false;
      if (!s) return true;
      return (
        l.title?.toLowerCase().includes(s) ||
        l.description?.toLowerCase().includes(s) ||
        l.category?.toLowerCase().includes(s)
      );
    });
    // Pengurutan disalin dari cara orang benar-benar mencari di toko: yang baru
    // dulu, atau yang paling murah. "Paling dilihat" jadi penanda laris — satu
    // -satunya sinyal populer yang benar-benar kita punya.
    const urutan = {
      baru: (a, b) => new Date(b.bumped_at || b.created_at || 0) - new Date(a.bumped_at || a.created_at || 0),
      murah: (a, b) => (a.price || 0) - (b.price || 0),
      mahal: (a, b) => (b.price || 0) - (a.price || 0),
      laris: (a, b) => (b.views || 0) - (a.views || 0),
    };
    return [...hasil].sort(urutan[urut] || urutan.baru);
  }, [listings, q, kategori, urut]);

  const pakaiCari = listings.length >= 6;
  // Pengurutan baru berguna kalau memang ada yang bisa diurutkan. Di toko
  // berisi dua barang, ia cuma tombol yang tidak mengubah apa pun.
  const pakaiUrut = listings.length >= 4;
  const URUT = [
    ["baru", "Terbaru"],
    ["murah", "Termurah"],
    ["mahal", "Termahal"],
    ["laris", "Paling dilihat"],
  ];

  return (
    <>
      {(pakaiCari || pakaiUrut || kategoriAda.length > 0) && (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          {pakaiCari && (
            <div className="relative sm:w-64">
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9db8a2]"
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
              >
                <path d="M21 21l-4.3-4.3M11 18a7 7 0 100-14 7 7 0 000 14z" />
              </svg>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari di toko ini…"
                aria-label="Cari barang di toko ini"
                className="w-full rounded-xl border border-[#e2f0e6] bg-white py-2 pl-9 pr-3 text-sm outline-none transition focus:border-[#134e35] dark:border-white/10 dark:bg-[var(--bg-surface-1)] dark:text-white"
              />
            </div>
          )}

          {pakaiUrut && (
            <select
              value={urut}
              onChange={(e) => setUrut(e.target.value)}
              aria-label="Urutkan barang"
              className="shrink-0 rounded-xl border border-[#e2f0e6] bg-white px-3 py-2 text-sm font-medium outline-none dark:border-white/10 dark:bg-[var(--bg-surface-1)] dark:text-white"
            >
              {URUT.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          )}

          {kategoriAda.length > 0 && (
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {kategoriAda.map((k) => {
                const aktif = kategori === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKategori(k)}
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${aktif
                        ? "border-transparent text-white"
                        : "border-[#e2f0e6] text-[#404943] hover:bg-[var(--bg-canvas)] dark:border-white/10 dark:text-[#9db8a2] dark:hover:bg-white/5"
                      }`}
                    style={aktif ? { background: warna.utama } : undefined}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tampil.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#c8ecd0] px-6 py-10 text-center text-sm text-[#59645c] dark:border-white/10 dark:text-[#9db8a2]">
          Tidak ada barang yang cocok dengan pencarianmu.
          <button
            onClick={() => { setQ(""); setKategori("Semua"); }}
            className="ml-1 font-semibold underline"
            style={{ color: warna.utama }}
          >
            Tampilkan semua
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 xs:gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {tampil.map((l) => (
            <ProductCard key={l.id} listing={l} tanpaPenjual />
          ))}

          {/* Toko baru biasanya berisi satu-dua barang, dan satu kartu yang
              terdampar di kiri baris membuat halamannya terlihat rusak.
              Kartu ini mengisi barisnya dengan sesuatu yang memang berguna —
              jalan keluar ke barang lain — bukan dengan ruang kosong. */}
          {tampil.length < 4 && (
            <Link
              href="/"
              className="flex min-h-[180px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-gray-300 p-4 text-center transition hover:border-gray-400 dark:border-slate-700 dark:hover:border-slate-600"
            >
              <span className="text-2xl text-gray-400 dark:text-slate-500" aria-hidden>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="inline-block h-[1em] w-[1em] shrink-0 align-[-0.125em] fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
                </svg>
              </span>
              <span className="text-sm font-semibold dark:text-white">Cari barang lain</span>
              <span className="text-xs text-gray-500 dark:text-slate-400">
                Lihat semua barang di marketplace
              </span>
            </Link>
          )}
        </div>
      )}
    </>
  );
}
