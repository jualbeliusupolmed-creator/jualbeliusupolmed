export const THEME = {
  // Exact Kampus Kita Web & Compose Color.kt Light Mode Default Tokens
  bgCanvas: "#FFFFFF",
  bgSurface1: "#F8FAFC",
  bgSurface2: "#F1F5F9",
  bgSurface3: "#E2E8F0",
  borderHairline: "#E2E8F0",
  borderStrong: "#CBD5E1",
  textInk: "#0F172A",
  textMuted: "#334155",
  textSubtle: "#64748B",

  // Emerald Brand Palette (KampusGreen + ForestPrimary + SoftMintContainer)
  emerald: "#146C43",
  emeraldHover: "#0F5132",
  emeraldForest: "#134E35",
  emeraldLight: "#DCFCE7",
  emeraldSoft: "#ECFDF5",
  emeraldBright: "#10B981",

  // Semantic & Cross-Screen Aliases
  emerald950: "#0A2E1F",
  emerald900: "#134E35",
  emerald800: "#146C43",
  emerald700: "#15803D",
  emerald600: "#10B981",
  emerald500: "#34D399",
  emerald100: "#DCFCE7",
  emerald50: "#ECFDF5",
  bgPage: "#FFFFFF",
  bgCard: "#F8FAFC",
  bgMuted: "#F1F5F9",
  border: "#E2E8F0",
  textPrimary: "#0F172A",
  textSecondary: "#334155",
  textInverse: "#FFFFFF",

  // Status
  amber600: "#D97706",
  amber100: "#FEF3C7",
  rose600: "#DC2626",
  rose100: "#FEE2E2",

  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    card: 18,
    xl: 20,
    pill: 999,
  },
} as const;

export const CATEGORIES = [
  "Semua",
  "Buku & Referensi",
  "Elektronik",
  "Perlengkapan Kuliah",
  "Fashion",
  "Konsumsi",
  "Kebutuhan Harian",
  "Lainnya",
] as const;

export function formatRupiah(value: number | string | null | undefined): string {
  const num = Number(value || 0);
  if (!Number.isFinite(num) || num <= 0) return "Gratis / Nego";
  return `Rp ${num.toLocaleString("id-ID")}`;
}
