"use client";

import { useState, useCallback, useEffect } from "react";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { hapticLight } from "@/lib/haptics";
import { Icon } from "@/components/Icons";
import { optimizeSupabaseImageUrl } from "@/lib/imageUrl";

export default function ProductGallery({ images = [], title }) {
  const imgs = Array.from(new Set(images.filter(Boolean)));
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [active, setActive] = useState(0);

  const handlePrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const handleNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    const nextIdx = emblaApi.selectedScrollSnap();
    setActive(nextIdx);
    hapticLight();
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
  }, [emblaApi, onSelect]);

  const scrollTo = useCallback(
    (index) => {
      if (emblaApi) emblaApi.scrollTo(index);
    },
    [emblaApi]
  );

  const handleZoomButtonClick = useCallback((event) => {
    if (event.target === event.currentTarget) {
      event.currentTarget.querySelector("img[data-zoom]")?.click();
    }
  }, []);

  if (imgs.length === 0) {
    return (
      <div
        role="img"
        aria-label={`Tidak ada foto untuk ${title || "produk ini"}`}
        className="grid aspect-square w-full place-items-center bg-gray-100 text-6xl dark:bg-slate-950 dark:text-slate-800"
      >
        <Icon.Box className="h-14 w-14" />
      </div>
    );
  }

  if (imgs.length === 1) {
    return (
      <div className="group relative aspect-square overflow-hidden bg-black/[0.03] dark:bg-black/40 sm:rounded-[24px]">
        <button
          type="button"
          onClick={handleZoomButtonClick}
          aria-label={`Perbesar foto ${title || "produk"}`}
          className="absolute inset-0 cursor-zoom-in border-0 p-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          <Image
            src={optimizeSupabaseImageUrl(imgs[0], { width: 900, quality: 82 })}
            alt={title}
            fill
            priority
            unoptimized
            sizes="(max-width: 1024px) 100vw, 550px"
            onError={(e) => {
              if (imgs[0] && e.currentTarget.src !== imgs[0]) e.currentTarget.src = imgs[0];
            }}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
            data-zoom
            data-zoom-alt={title}
          />
          <span className="pointer-events-none absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white opacity-60 backdrop-blur-sm transition-opacity group-hover:opacity-100">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
              <circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35M11 8v6M8 11h6"/>
            </svg>
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="group relative">
      {/* Main Image View */}
      <div className="relative overflow-hidden bg-black/[0.03] dark:bg-black/40 sm:rounded-[24px] aspect-square" ref={emblaRef}>
        <div className="flex h-full touch-pan-y">
          {imgs.map((src, i) => (
            <div className="relative min-w-0 flex-[0_0_100%] h-full" key={i}>
              <button
                type="button"
                onClick={handleZoomButtonClick}
                aria-label={`Perbesar foto ${i + 1} dari ${imgs.length}`}
                className="absolute inset-0 cursor-zoom-in border-0 p-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                <Image
                  src={optimizeSupabaseImageUrl(src, { width: 900, quality: 82 })}
                  alt={imgs.length > 1 ? `${title}, foto ${i + 1} dari ${imgs.length}` : title}
                  fill
                  unoptimized
                  priority={i === 0}
                  sizes="(max-width: 1024px) 100vw, 550px"
                  onError={(e) => {
                    if (src && e.currentTarget.src !== src) e.currentTarget.src = src;
                  }}
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  data-zoom
                  data-zoom-alt={imgs.length > 1 ? `${title}, foto ${i + 1} dari ${imgs.length}` : title}
                />
                <span className="pointer-events-none absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white opacity-60 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
                    <circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35M11 8v6M8 11h6"/>
                  </svg>
                </span>
              </button>
            </div>
          ))}
        </div>
        {imgs.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 opacity-100 shadow-md transition-colors duration-150 hover:bg-white focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 dark:bg-slate-900/90 dark:text-white dark:hover:bg-slate-900"
              aria-label="Foto sebelumnya"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 opacity-100 shadow-md transition-colors duration-150 hover:bg-white focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 dark:bg-slate-900/90 dark:text-white dark:hover:bg-slate-900"
              aria-label="Foto berikutnya"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}

        {/* Floating Dot Indicators */}
        {imgs.length > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm">
            {imgs.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                  i === active ? "w-3 bg-white" : "bg-white/50"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnails */}
      {imgs.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {imgs.map((src, i) => (
            <button
              type="button"
              key={i}
              onClick={() => scrollTo(i)}
              aria-label={`Lihat foto ${i + 1}`}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-[14px] border-[2.5px] transition-transform duration-150 no-tap-highlight ${
                i === active
                  ? "border-slate-900 dark:border-white scale-[0.96]"
                  : "border-transparent opacity-60 hover:opacity-100"
              }`}
            >
              <Image src={src} alt="" fill unoptimized sizes="64px" loading="lazy" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
