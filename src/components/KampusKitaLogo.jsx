"use client";

import { useId } from "react";

/**
 * Logo resmi Kampus Kita — pita huruf "K" terlipat.
 * - variant="dark-badge": latar hijau tua (#003622), batang krem (#f7f7f2) + pita lime (#a3e635)
 * - variant="light-badge": latar krem (#f7f7f2), batang hijau tua (#003622) + pita lime (#9fe81e)
 * - variant="plain": tanpa kotak latar, batang hijau tua + pita lime (untuk header terang)
 */
export function KampusKitaMark({
  size = 40,
  variant = "dark-badge",
  className = "",
}) {
  const gradId = useId().replace(/:/g, "");
  const isDarkBg = variant === "dark-badge";
  const stemColor = isDarkBg ? "#f7f7f2" : "#003622";

  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`kk-lime-${gradId}`} x1="18" y1="84" x2="86" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#84cc16" />
          <stop offset="55%" stopColor="#a3e635" />
          <stop offset="100%" stopColor="#bef264" />
        </linearGradient>
      </defs>

      {variant === "dark-badge" && (
        <rect x="2" y="2" width="96" height="96" rx="26" fill="#003622" />
      )}
      {variant === "light-badge" && (
        <rect x="2" y="2" width="96" height="96" rx="26" fill="#f7f7f2" />
      )}

      {/* Lower-right diagonal leg */}
      <path
        d="M36 52 L73 79"
        stroke={stemColor}
        strokeWidth="20"
        strokeLinecap="round"
      />

      {/* Left vertical stem */}
      <rect x="19" y="16" width="20" height="68" rx="10" fill={stemColor} />

      {/* Sweeping lime ribbon */}
      <path
        d="M19 63 C19 56 24 50 31 45 L68 19 C73 15.5 80 17 83.5 22 C87 27 85.5 34 80.5 37.5 L35 69 C28 73.5 19 78 19 84 Z"
        fill={`url(#kk-lime-${gradId})`}
      />
    </svg>
  );

  return svg;
}
