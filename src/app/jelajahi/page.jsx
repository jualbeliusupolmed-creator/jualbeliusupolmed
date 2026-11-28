import JelajahiHubClient from "./JelajahiHubClient";

export const metadata = {
  title: "Jelajahi Kampus Kita",
  description: "Pusat layanan terpadu mahasiswa: Agenda Kampus, Direktori Kampus, Lost & Found, Komunitas & UKM, dan Pusat Bantuan.",
  alternates: { canonical: "/jelajahi" },
};

export default function JelajahiPage() {
  return <JelajahiHubClient />;
}
