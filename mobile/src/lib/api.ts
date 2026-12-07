import * as Linking from "expo-linking";
import { getAuthToken } from "./storage";

export const BASE_URL = (
  process.env.EXPO_PUBLIC_BASE_URL || "https://www.kampuskita.my.id"
).replace(/\/+$/, "");

export function resolveImageUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${BASE_URL}${trimmed}`;
  return `${BASE_URL}/${trimmed}`;
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();
  const headers = new Headers(options.headers || {});
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error || data?.message || `Request gagal (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function uploadWebpImage(uri: string): Promise<string> {
  const form = new FormData();
  form.append("folder", "listings");
  form.append("file", {
    uri,
    name: `upload-${Date.now()}.webp`,
    type: "image/webp",
  } as unknown as Blob);

  const res = await apiFetch<{ url: string }>("/api/upload", {
    method: "POST",
    body: form,
  });
  return res.url;
}

export async function openListingWhatsApp(listingId: string): Promise<void> {
  const token = await getAuthToken();
  const headers = new Headers();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  headers.set("Accept", "application/json");

  const res = await fetch(`${BASE_URL}/chat-wa/${encodeURIComponent(listingId)}?format=json`, {
    headers,
  });

  if (
    res.url &&
    (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(res.url) ||
      res.url.startsWith("whatsapp://"))
  ) {
    await Linking.openURL(res.url);
    return;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Gagal menghubungi penjual (${res.status}).`);
  }
  if (!data?.whatsappUrl) {
    throw new Error(data?.message || data?.error || "Nomor WhatsApp penjual belum tersedia.");
  }
  await Linking.openURL(data.whatsappUrl);
}
