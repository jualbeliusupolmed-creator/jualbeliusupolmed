import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "kampuskita_seller_token";
const FAVORITES_KEY = "kampuskita_favorites_v1";
const CART_KEY = "kampuskita_cart_v1";

export interface SavedProductItem {
  id: string;
  listing_code?: string | null;
  title: string;
  price: number;
  image_url?: string | null;
  campus?: string | null;
  seller_name?: string | null;
  category?: string | null;
  qty?: number;
}

export async function saveAuthToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getAuthToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function clearAuthToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // ignore cleanup failure
  }
}

export async function getFavorites(): Promise<SavedProductItem[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function toggleFavorite(item: SavedProductItem): Promise<SavedProductItem[]> {
  const list = await getFavorites();
  const exists = list.some((x) => x.id === item.id);
  const next = exists ? list.filter((x) => x.id !== item.id) : [item, ...list];
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  return next;
}

export async function getCart(): Promise<SavedProductItem[]> {
  try {
    const raw = await AsyncStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addToCart(item: SavedProductItem): Promise<SavedProductItem[]> {
  const list = await getCart();
  const idx = list.findIndex((x) => x.id === item.id);
  let next: SavedProductItem[];
  if (idx >= 0) {
    next = list.map((x, i) => (i === idx ? { ...x, qty: (x.qty || 1) + 1 } : x));
  } else {
    next = [{ ...item, qty: 1 }, ...list];
  }
  await AsyncStorage.setItem(CART_KEY, JSON.stringify(next));
  return next;
}

export async function removeFromCart(id: string): Promise<SavedProductItem[]> {
  const list = await getCart();
  const next = list.filter((x) => x.id !== id);
  await AsyncStorage.setItem(CART_KEY, JSON.stringify(next));
  return next;
}
