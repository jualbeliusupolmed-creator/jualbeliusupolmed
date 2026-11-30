import { listPublishedPortfolios } from "@/lib/studentPortfolioStore";
import PortofolioDirectoryClient from "./PortofolioDirectoryClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Direktori Portofolio & Talenta Mahasiswa USU - POLMED | Kampus Kita",
  description:
    "Temukan profil profesional, CV digital, karya proyek, dan layanan freelance dari mahasiswa terbaik Universitas Sumatera Utara & Politeknik Negeri Medan.",
  alternates: { canonical: "/portofolio" },
};

export default async function PortofolioDirectoryPage() {
  const portfolios = await listPublishedPortfolios({ limit: 80 });
  return <PortofolioDirectoryClient initialPortfolios={portfolios} />;
}
