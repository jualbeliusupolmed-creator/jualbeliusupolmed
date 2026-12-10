"use client";

import { memo, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { rupiah } from "@/lib/fees";
import CartButton from "@/components/CartButton";
import { buildSlug } from "@/lib/slug";
import { Icon } from "@/components/Icons";
import { cn, firstCodePoint } from "@/lib/utils";
import { isListingAvailable } from "@/lib/listingAvailability";
import { optimizeSupabaseImageUrl } from "@/lib/imageUrl";

/**
 * ProductCard: Kartu produk marketplace yang ultra-efisien, ringkas, padat, dan cepat di-scroll.
 * Dioptimasi dengan React.memo, unoptimized direct CDN images (tanpa bottleneck CPU server),
 * dan CSS content-visibility virtualization.
 *
 * @param {object} listing - Objek data iklan produk
 * @param {boolean} tanpaPenjual - Sembunyikan nama penjual jika di halaman profil toko
 * @param {boolean} hideCartButton - Sembunyikan tombol keranjang (mis. di halaman /favorit & /keranjang)
 */
function ProductCard({ listing, tanpaPenjual = false, hideCartButton = false }) {
  const [isFavorited, setIsFavorited] = useState(false);

  useEffect(() => {
    if (!listing?.id) return;
    try {
      const raw = JSON.parse(localStorage.getItem("kk_favorites") || "{}");
      setIsFavorited(Boolean(raw[listing.id]));
    } catch {
      setIsFavorited(false);
    }
  }, [listing?.id]);

  if (!listing) return null;

  function toggleFavorite(event) {
    event.preventDefault();
    event.stopPropagation();
    try {
      const raw = JSON.parse(localStorage.getItem("kk_favorites") || "{}");
      const next = !raw[listing.id];
      if (next) raw[listing.id] = true;
      else delete raw[listing.id];
      localStorage.setItem("kk_favorites", JSON.stringify(raw));
      setIsFavorited(next);
      window.dispatchEvent(new Event("favorites-changed"));
    } catch {
      // ignore storage errors
    }
  }

  const isAvailable = isListingAvailable(listing);
  const unavailableLabel = listing.status === "sold"
    ? "SUDAH TERJUAL"
    : listing.stock !== null && listing.stock !== undefined && Number(listing.stock) <= 0
    ? "STOK HABIS"
    : "TIDAK AKTIF";
  const condLabel = listing.condition === "new" ? "Baru" : "Preloved";
  const detailUrl = `/produk/${buildSlug(listing.title, listing.id)}`;
  const sellerName =
    listing.seller_name && listing.seller_name.trim().length > 2 && !/^User\s+\d+$/i.test(listing.seller_name)
      ? listing.seller_name
      : listing.campus && listing.campus !== "Semua"
      ? `Mhs ${listing.campus}`
      : "Mhs";
  const sellerCampus = listing.seller_profiles?.student_campus ||
    (listing.campus && listing.campus !== "Semua" ? listing.campus : "");
  const sellerMeta = listing.seller_profiles?.student_faculty ||
    listing.seller_profiles?.faculty ||
    sellerCampus;
  const sellerInitial = firstCodePoint(sellerName).toUpperCase() || "M";
  const isStudentVerified = listing.seller_profiles?.student_verified || listing.student_verified;
  const isNegotiable = /nego/i.test(listing.description || "");

  return (
    <article
      className="feed-card-contain group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-colors duration-150 hover:border-emerald-500/40 hover:shadow-md active:scale-[0.985] motion-reduce:transform-none dark:border-white/10 dark:bg-slate-900"
    >
      <Link href={detailUrl} className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-inset">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
          {listing.image_url ? (
            <Image
              src={optimizeSupabaseImageUrl(listing.image_url, { width: 380, quality: 72 })}
              alt={listing.title}
              fill
              unoptimized
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 250px"
              loading="lazy"
              decoding="async"
              onError={(e) => {
                if (listing.image_url && e.currentTarget.src !== listing.image_url) {
                  e.currentTarget.src = listing.image_url;
                }
              }}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
              <span className="material-symbols-outlined text-[20px] text-slate-300 sm:text-[24px]">
                inventory_2
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-slate-400">
                Foto Penjual
              </span>
            </div>
          )}

          <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
            <span className="rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs backdrop-blur-sm">
              {condLabel}
            </span>
            {isStudentVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-800/95 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                <Icon.Check className="h-2.5 w-2.5" />
                KTM valid
              </span>
            )}
            {!isAvailable && (
              <span className="rounded-full bg-slate-900/90 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                {unavailableLabel}
              </span>
            )}
            {listing.type === "sewa" && (
              <span className="rounded-full bg-teal-800/95 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                Sewa
              </span>
            )}
            {listing.featured && isAvailable && (
              <span className="rounded-full bg-emerald-900/95 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                Unggulan
              </span>
            )}
          </div>
        </div>

        <div className="space-y-1 px-2 py-2 sm:space-y-1.5 sm:px-3.5 sm:py-3">
          {!tanpaPenjual && (
            <div className="flex min-w-0 items-center gap-1.5 text-[10px] leading-none sm:text-[11px]">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[8px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 sm:h-[18px] sm:w-[18px] sm:text-[9px]">
                {sellerInitial}
              </span>
              <span className="min-w-0 truncate font-semibold text-slate-800 dark:text-slate-100">
                {sellerName}
              </span>
              {sellerMeta && (
                <span className="min-w-0 truncate text-slate-400 dark:text-slate-500">
                  ({sellerMeta})
                </span>
              )}
            </div>
          )}

          <div className="space-y-0.5">
            <h3
              className="line-clamp-1 text-xs font-bold leading-tight tracking-tight text-slate-900 transition-colors duration-150 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-400 sm:text-sm"
              title={listing.title}
            >
              {listing.title}
            </h3>
            {(() => {
              const cleanDesc = (listing.description || "")
                .replace(/(Brand|Model|RAM \/ Storage|Kelengkapan|Garansi|Minus|Alasan jual):/gi, "")
                .trim();
              return cleanDesc ? (
                <p className="line-clamp-1 text-[10px] leading-3 text-slate-500 dark:text-slate-400 sm:text-[11px]">
                  {cleanDesc}
                </p>
              ) : null;
            })()}
          </div>

          <div className="flex min-w-0 items-center justify-between gap-1.5">
            <div className="min-w-0">
              <span className="block truncate text-[13px] font-extrabold leading-tight text-emerald-800 dark:text-emerald-400 sm:text-base">
                {rupiah(listing.price)}
              </span>
              {listing.type === "sewa" && listing.rental_period && (
                <span className="block text-[9.5px] leading-tight text-slate-400">
                  per {listing.rental_period}
                </span>
              )}
            </div>
            {isNegotiable && (
              <span className="shrink-0 rounded-md bg-[#f5f5f7] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#134e35] dark:bg-[#272729] dark:text-[#34d399]">
                Bisa nego
              </span>
            )}
          </div>

          <div className="flex min-w-0 items-center gap-1.5 text-[10px] font-medium leading-tight text-slate-500 dark:text-slate-400 sm:text-[11px]">
            <Icon.MapPin className="h-3 w-3 shrink-0 text-emerald-700 dark:text-emerald-400 sm:h-3.5 sm:w-3.5" />
            <span className="truncate">{listing.area || (listing.campus === "Semua" ? "Sekitar Kampus" : listing.campus) || "Sekitar Kampus"}</span>
          </div>
        </div>
      </Link>
      <div className="mt-auto grid grid-cols-2 gap-1.5 px-2 pb-2 sm:gap-2 sm:px-3.5 sm:pb-3.5">
        <Link
          href={detailUrl}
          className={cn(
            "inline-flex min-h-11 items-center justify-center gap-1 rounded-lg bg-slate-100 px-2 text-[10px] font-semibold text-slate-700 transition-colors duration-150 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:text-[11px]",
            !isAvailable ? "col-span-2" : ""
          )}
        >
          <Icon.Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          Detail
        </Link>
        {isAvailable && (
          listing.has_seller_wa === false ? (
            <Link
              href={detailUrl}
              className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg bg-emerald-800 px-2 text-[10px] font-bold text-white transition-colors duration-150 hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:text-[11px]"
            >
              <Icon.MessageCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              Tawar / Chat
            </Link>
          ) : (
            <a
              href={`/chat-wa/${listing.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg bg-emerald-800 px-2 text-[10px] font-bold text-white transition-colors duration-150 hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:text-[11px]"
            >
              <Icon.WhatsApp className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              Chat WA
            </a>
          )
        )}
      </div>
      {isAvailable && !hideCartButton && (
        <div className="absolute right-2 top-2 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleFavorite}
            aria-label={isFavorited ? "Hapus dari favorit" : "Simpan ke favorit"}
            title={isFavorited ? "Hapus dari favorit" : "Simpan ke favorit"}
            className={`flex h-10 w-10 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-transform duration-150 motion-reduce:transition-none active:scale-95 ${
              isFavorited
                ? "bg-rose-500 text-white"
                : "bg-white/90 text-slate-700 hover:text-rose-500 dark:bg-slate-900/90 dark:text-slate-200"
            }`}
          >
            <span
              className={`material-symbols-outlined text-[18px] ${isFavorited ? "material-symbols-fill" : ""}`}
              aria-hidden="true"
            >
              favorite
            </span>
          </button>
          <CartButton
            listing={listing}
            className="!flex !h-10 !w-10 !items-center !justify-center !shadow-sm text-slate-700 backdrop-blur-sm transition-transform duration-150 motion-reduce:transition-none active:scale-95 [&_svg]:!h-5 [&_svg]:!w-5"
          />
        </div>
      )}
    </article>
  );
}

export default memo(ProductCard);
