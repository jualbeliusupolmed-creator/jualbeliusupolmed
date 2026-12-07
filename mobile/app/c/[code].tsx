import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { apiFetch } from "@/lib/api";
import { THEME } from "@/theme";

export default function ShortCodeRedirectScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string }>();
  const code = Array.isArray(params.code) ? params.code[0] : params.code || "";
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const resolveCode = async () => {
      if (!code.trim()) {
        setError("Kode produk tidak valid.");
        return;
      }
      try {
        const res = await apiFetch<{
          ok?: boolean;
          listing?: { id: string; slug?: string | null; title?: string };
        }>(`/api/listings/detail?slug=${encodeURIComponent(code.trim())}`);
        if (!active) return;
        const targetSlug = res?.listing?.slug || res?.listing?.id;
        if (res?.ok && targetSlug) {
          router.replace(`/produk/${encodeURIComponent(targetSlug)}` as Href);
        } else {
          setError("Produk dengan kode ini tidak ditemukan atau sudah tidak tayang.");
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Produk tidak ditemukan.");
        }
      }
    };
    void resolveCode();
    return () => {
      active = false;
    };
  }, [code, router]);

  return (
    <View style={styles.container}>
      {error ? (
        <View style={styles.card}>
          <Ionicons name="alert-circle-outline" size={32} color={THEME.rose600} />
          <Text style={styles.title}>Produk Tidak Ditemukan</Text>
          <Text style={styles.sub}>{error}</Text>
          <Pressable style={styles.btn} onPress={() => router.replace("/(tabs)")}>
            <Text style={styles.btnText}>Kembali ke Beranda</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.emerald} />
          <Text style={styles.sub}>Membuka iklan {code.toUpperCase()}...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bgCanvas,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  center: { alignItems: "center", gap: 12 },
  card: {
    width: "100%",
    padding: 20,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    alignItems: "center",
    gap: 10,
  },
  title: { fontSize: 17, fontWeight: "800", color: THEME.textInk },
  sub: { fontSize: 13, color: THEME.textSubtle, textAlign: "center", lineHeight: 19 },
  btn: {
    marginTop: 6,
    paddingHorizontal: 20,
    height: 42,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
    justifyContent: "center",
    alignItems: "center",
  },
  btnText: { color: THEME.textInverse, fontSize: 13, fontWeight: "700" },
});
