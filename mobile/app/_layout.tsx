import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Appearance } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@/lib/auth";
import { THEME } from "@/theme";

export default function RootLayout() {
  useEffect(() => {
    try {
      Appearance.setColorScheme?.("light");
    } catch {
      // ignore if unsupported
    }
  }, []);
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" backgroundColor={THEME.bgCanvas} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: THEME.bgCanvas },
            headerTintColor: THEME.textInk,
            headerShadowVisible: false,
            headerTitleStyle: { fontWeight: "700", color: THEME.textInk },
            contentStyle: { backgroundColor: THEME.bgCanvas },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="akun" options={{ title: "Dashboard Saya", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="toko" options={{ title: "Profil Toko", headerBackTitle: "Akun" }} />
          <Stack.Screen name="produk/[slug]" options={{ title: "Detail Produk", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="jual" options={{ title: "Pasang Iklan", headerBackTitle: "Batal" }} />
          <Stack.Screen name="favorit" options={{ title: "Produk Favorit", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="keranjang" options={{ title: "Keranjang", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="berita/[slug]" options={{ title: "Berita Kampus", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="dicari" options={{ title: "Titip Cari (WTB)", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="mading" options={{ title: "Mading & Menfess", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="agenda" options={{ title: "Agenda Kampus", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="organisasi" options={{ title: "Organisasi & Oprec", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="organisasi-daftar" options={{ title: "Daftarkan Organisasi", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="mading/[id]" options={{ title: "Detail Mading", headerBackTitle: "Mading" }} />
          <Stack.Screen name="edit/[id]" options={{ title: "Edit Iklan", headerBackTitle: "Dashboard" }} />
          <Stack.Screen name="c/[code]" options={{ title: "Membuka Iklan", headerBackTitle: "Beranda" }} />
          <Stack.Screen name="lost-found" options={{ title: "Lost & Found", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="bantuan" options={{ title: "Bantuan & FAQ", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="chat" options={{ title: "Obrolan", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="cari-teman" options={{ title: "Cari Teman", headerBackTitle: "Obrolan" }} />
          <Stack.Screen name="teman-kampus" options={{ title: "Swipe Teman Kampus", headerBackTitle: "Obrolan" }} />
          <Stack.Screen name="toko/[slug]" options={{ title: "Etalase Toko", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="jasa" options={{ title: "Jasa Mahasiswa", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="swap" options={{ title: "Swap & Kenalan", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="portofolio" options={{ title: "Portofolio Mahasiswa", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="direktori" options={{ title: "Direktori Kampus", headerBackTitle: "Kembali" }} />
          <Stack.Screen name="dokumen" options={{ title: "Harga & Panduan", headerBackTitle: "Kembali" }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
