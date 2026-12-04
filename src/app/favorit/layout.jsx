export const metadata = {
  title: "Barang Favorit",
  description:
    "Daftar barang dan jasa yang kamu simpan di Kampus Kita.",
  alternates: { canonical: "/favorit" },
  robots: { index: false, follow: true },
};

export default function FavoritLayout({ children }) {
  return children;
}
