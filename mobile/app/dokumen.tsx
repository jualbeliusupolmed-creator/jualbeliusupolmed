import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { apiFetch } from "@/lib/api";
import { THEME, formatRupiah } from "@/theme";

type DocTab = "harga" | "aman" | "syarat" | "privasi" | "refund" | "gabung";

interface ConfigPricing {
  freeMode?: boolean;
  listingDays?: number;
  adPoster?: number;
  bump?: number;
  featuredPerDay?: number;
  proMonthly?: number;
  renewalFee?: number;
}

const DOC_TABS: Array<{ key: DocTab; label: string }> = [
  { key: "harga", label: "Daftar Harga" },
  { key: "gabung", label: "Cara Bergabung" },
  { key: "aman", label: "Panduan Aman" },
  { key: "refund", label: "Refund & Return" },
  { key: "syarat", label: "Syarat" },
  { key: "privasi", label: "Privasi" },
];

function parseTab(raw?: string): DocTab {
  if (
    raw === "aman" ||
    raw === "syarat" ||
    raw === "privasi" ||
    raw === "refund" ||
    raw === "gabung"
  ) {
    return raw;
  }
  return "harga";
}

export default function DokumenScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<DocTab>(() => parseTab(params.tab));
  const [pricing, setPricing] = useState<ConfigPricing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params.tab) setTab(parseTab(params.tab));
  }, [params.tab]);

  useEffect(() => {
    apiFetch<{ pricing?: ConfigPricing }>("/api/config")
      .then((res) => {
        if (res?.pricing) setPricing(res.pricing);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const listingDays = Number(pricing?.listingDays || 14);
  const promoServices = [
    {
      title: "Jual Barang & Tawarkan Jasa Mahasiswa",
      price: 0,
      badge: "Rp 0 · 0% Komisi",
      desc: "Pasang iklan barang kuliah, elektronik, buku, atau jasa mahasiswa gratis dan transaksi langsung via COD / transfer pribadi.",
    },
    {
      title: "Paket Penjual PRO",
      price: Number(pricing?.proMonthly ?? 49000),
      badge: "Per Bulan",
      desc: "Jual barang sepuasnya tanpa batas kuota + lencana Penjual Pro terverifikasi selama 30 hari.",
    },
    {
      title: "Naikkan Barang (Bump)",
      price: Number(pricing?.bump ?? 1000),
      badge: "Per Sundul",
      desc: "Naikkan kembali posisi iklan ke bagian teratas agar dilihat lebih banyak mahasiswa.",
    },
    {
      title: "Promosi Unggulan (Featured)",
      price: Number(pricing?.featuredPerDay ?? 5000),
      badge: "Per Hari",
      desc: "Tampilkan iklan di blok sorotan utama Kampus Kita untuk jangkauan maksimal.",
    },
    {
      title: "Promosi Poster",
      price: Number(pricing?.adPoster ?? 10000),
      badge: `Aktif ${listingDays} Hari`,
      desc: "Cocok untuk poster acara kampus, seminar, lomba, dan produk digital.",
    },
    {
      title: "Perpanjang Masa Tayang",
      price: Number(pricing?.renewalFee ?? 2000),
      badge: `+${listingDays} Hari`,
      desc: "Lanjutkan masa tayang iklan yang hampir habis tanpa mengisi ulang data dari awal.",
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {DOC_TABS.map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setTab(item.key)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {tab === "harga" ? (
        <View style={styles.section}>
          <Text style={styles.title}>Daftar Harga & Layanan</Text>
          <Text style={styles.subtitle}>
            Tarif layanan sinkron langsung dengan pengaturan Kampus Kita untuk menjaga transaksi mahasiswa tetap gratis.
          </Text>
          {loading ? (
            <ActivityIndicator color={THEME.emerald} style={{ marginVertical: 16 }} />
          ) : (
            promoServices.map((srv) => (
              <View key={srv.title} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{srv.title}</Text>
                  <Text style={styles.badge}>{srv.badge}</Text>
                </View>
                <Text style={styles.price}>
                  {srv.price === 0 ? "GRATIS (Rp 0)" : formatRupiah(srv.price)}
                </Text>
                <Text style={styles.bodyText}>{srv.desc}</Text>
              </View>
            ))
          )}
        </View>
      ) : null}

      {tab === "aman" ? (
        <View style={styles.section}>
          <Text style={styles.title}>Panduan Transaksi Aman COD Kampus</Text>
          {[
            "Temui penjual atau pembeli di tempat ramai dan terang di area kampus (Pendopo USU, Kantin Pusat, Perpustakaan, atau Lobby Fakultas).",
            "Cek kondisi fisik barang, baterai, fungsi kamera/layar, dan kelengkapan sebelum menyerahkan pembayaran.",
            "Hindari transfer uang muka (DP) ke nomor rekening yang tidak terverifikasi jika belum pernah bertemu langsung.",
            "Gunakan fitur Lapor Iklan jika menemukan indikasi penipuan atau barang terlarang agar otomatis ditinjau.",
          ].map((rule, i) => (
            <View key={i} style={styles.card}>
              <View style={styles.ruleRow}>
                <Ionicons name="shield-checkmark" size={18} color={THEME.emerald} />
                <Text style={[styles.bodyText, { flex: 1 }]}>{rule}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {tab === "syarat" ? (
        <View style={styles.section}>
          <Text style={styles.title}>Syarat & Ketentuan Penggunaan</Text>
          <View style={styles.card}>
            <Text style={styles.bodyText}>
              1. Kampus Kita adalah platform perantara komunitas mahasiswa untuk jual beli, pre-order, mading, dan informasi kampus.{"\n\n"}
              2. Pengguna wajib mencantumkan informasi barang/jasa yang jujur, tidak melanggar hukum, bebas produk ilegal, senjata, narkotika, dan penipuan.{"\n\n"}
              3. Iklan yang menerima laporan komunitas melebihi batas moderasi dapat disembunyikan otomatis oleh sistem.{"\n\n"}
              4. Untuk layanan berbayar seperti Paket PRO atau iklan unggulan, pembayaran bersifat final setelah fitur aktif berjalan.
            </Text>
          </View>
        </View>
      ) : null}

      {tab === "privasi" ? (
        <View style={styles.section}>
          <Text style={styles.title}>Kebijakan Privasi Data Mahasiswa</Text>
          <View style={styles.card}>
            <Text style={styles.bodyText}>
              1. Nomor WhatsApp, email kampus, dan data akun disimpan terenkripsi untuk keperluan otentikasi dan keamanan transaksi antar-mahasiswa.{"\n\n"}
              2. Halaman produk publik tidak membocorkan nomor pribadi secara mentah kepada scraper atau bot tanpa interaksi yang sah.{"\n\n"}
              3. Token sesi mobile disimpan secara lokal di perangkat dan hanya dikirim lewat HTTPS ke server Kampus Kita.{"\n\n"}
              4. Kamu dapat memperbarui atau mengajukan penghapusan data akun kapan saja melalui menu Bantuan.
            </Text>
          </View>
        </View>
      ) : null}

      {tab === "refund" ? (
        <View style={styles.section}>
          <Text style={styles.title}>Kebijakan Pengembalian Dana & Barang</Text>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>1. Refund Layanan Promosi & PRO</Text>
            <Text style={styles.bodyText}>
              • Layanan berbayar yang telah dikonfirmasi dan aktif (Sundul, Sorot, Poster, atau Paket PRO) tidak dapat dibatalkan sepihak.{"\n"}
              • Refund hanya diberikan jika terjadi kendala teknis sistem (pembayaran terverifikasi namun fitur gagal aktif dalam 1x24 jam) dan diajukan maksimal 3x24 jam dengan bukti transaksi QRIS.
            </Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>2. Return & Penukaran Barang Fisik</Text>
            <Text style={styles.bodyText}>
              • Pengembalian atau penukaran barang fisik hanya berlaku maksimal 3 hari kalender apabila barang diterima rusak, cacat, atau tidak sesuai deskripsi (disertai bukti foto/video unboxing).{"\n"}
              • Barang harus dalam kondisi asli beserta kelengkapannya. Biaya kirim pengembalian ditanggung pembeli kecuali disepakati lain bersama penjual.
            </Text>
          </View>
        </View>
      ) : null}

      {tab === "gabung" ? (
        <View style={styles.section}>
          <Text style={styles.title}>Cara Bergabung di Kampus Kita</Text>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Cara Menjual Barang & Jasa</Text>
            <Text style={styles.bodyText}>
              1. Masuk menggunakan nomor WhatsApp, Email, atau akun Google.{"\n"}
              2. Pasang iklan langsung di tab Jual atau ajukan lewat grup komunitas.{"\n"}
              3. Iklan tayang GRATIS (Rp 0) dan komisi jual-beli antar-mahasiswa 0%.
            </Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Cara Membeli dengan Aman</Text>
            <Text style={styles.bodyText}>
              1. Temukan barang, Open PO, atau jasa mahasiswa sesuai kampusmu.{"\n"}
              2. Gunakan tombol Chat Dalam Aplikasi, Tawar Harga, atau Hubungi via WhatsApp.{"\n"}
              3. Utamakan COD di lokasi publik area kampus.
            </Text>
          </View>
          <Pressable
            style={styles.helpBtn}
            onPress={() => void Linking.openURL("https://chat.whatsapp.com/H82M2J0bM7A6wQ3Y9iX7kE")}
          >
            <Ionicons name="logo-whatsapp" size={18} color={THEME.emerald} />
            <Text style={styles.helpBtnText}>Gabung Grup WhatsApp Komunitas</Text>
          </Pressable>
          <Pressable
            style={styles.helpBtn}
            onPress={() => router.push("/organisasi-daftar" as Href)}
          >
            <Ionicons name="people-outline" size={18} color={THEME.emerald} />
            <Text style={styles.helpBtnText}>Daftarkan Organisasi / UKM Kampus</Text>
          </Pressable>
        </View>
      ) : null}

      <Pressable style={styles.helpBtn} onPress={() => router.push("/bantuan")}>
        <Ionicons name="help-buoy-outline" size={18} color={THEME.emerald} />
        <Text style={styles.helpBtnText}>Butuh Bantuan / Buat Tiket Aduan?</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 14, gap: 14, paddingBottom: 40 },
  tabs: { gap: 8 },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  tabActive: { backgroundColor: THEME.emerald, borderColor: THEME.emerald },
  tabText: { fontSize: 12.5, fontWeight: "700", color: THEME.textMuted },
  tabTextActive: { color: THEME.textInverse },
  section: { gap: 10 },
  title: { fontSize: 18, fontWeight: "800", color: THEME.textInk },
  subtitle: { fontSize: 12.5, color: THEME.textSubtle, lineHeight: 18 },
  card: {
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    padding: 14,
    gap: 5,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  cardTitle: { flex: 1, fontSize: 14, fontWeight: "800", color: THEME.textInk },
  badge: {
    fontSize: 10,
    fontWeight: "700",
    color: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radius.pill,
  },
  price: { fontSize: 16, fontWeight: "800", color: THEME.emerald },
  bodyText: { fontSize: 13, color: THEME.textMuted, lineHeight: 19 },
  ruleRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  helpBtn: {
    height: 44,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.emerald,
    backgroundColor: THEME.emeraldSoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  helpBtnText: { fontSize: 13, fontWeight: "700", color: THEME.emerald },
});
