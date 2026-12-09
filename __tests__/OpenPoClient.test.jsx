import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import OpenPoClient from "../src/app/open-po/OpenPoClient";

vi.mock("next/link", async () => {
  const React = await import("react");
  return {
    default: ({ children, ...props }) => React.createElement("a", props, children),
  };
});

vi.mock("@/components/SesiProvider", () => ({
  useSesi: () => ({ wa: "6281234567890", nama: "Budi Mahasiswa", profil: { name: "Budi Mahasiswa" } }),
}));

vi.mock("@/components/DownloadPosterButton", () => ({
  default: () => null,
}));

const batch = {
  id: "batch-1",
  title: "Paket makan siang",
  name: "Paket makan siang",
  category: "Makanan",
  price: 18000,
  quota: 10,
  reserved: 2,
  closes_at: "2027-01-01T10:00:00.000Z",
  pickup_point: "Perpustakaan USU",
  pickup_note: "Bayar saat ambil",
  seller_name: "Penjual",
  campus: "USU",
  unit: "paket",
  status: "open",
  description: "Paket makan siang lengkap untuk mahasiswa.",
};

describe("OpenPoClient", () => {
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("distinguishes an empty active catalog from filters with no matches", () => {
    const { rerender } = render(<OpenPoClient initialBatches={[]} />);

    expect(screen.getByText("Belum ada Open PO aktif saat ini")).toBeInTheDocument();

    rerender(<OpenPoClient initialBatches={[batch]} />);
    const categories = within(screen.getByRole("group", { name: "Kategori Open PO" }));
    fireEvent.click(categories.getByRole("button", { name: "Minuman" }));

    expect(screen.getByText("Produk yang kamu cari tidak ditemukan")).toBeInTheDocument();
  });

  it("uses the batch quota to show an accessible progress value", () => {
    render(<OpenPoClient initialBatches={[batch]} />);

    expect(
      screen.getByRole("progressbar", { name: "2 dari 10 kuota sudah dipesan" })
    ).toHaveAttribute("aria-valuenow", "2");
    expect(screen.getByText("2 dari 10 terpesan")).toBeInTheDocument();
  });

  it("opens Detail Produk → Checkout stepper → closes with Escape", () => {
    render(<OpenPoClient initialBatches={[batch]} isAuthenticated />);
    const viewButton = screen.getByRole("button", { name: `Lihat Produk ${batch.name}` });

    fireEvent.click(viewButton);
    expect(screen.getByRole("dialog", { name: batch.name })).toBeInTheDocument();
    expect(screen.getByText(batch.description)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pesan Sekarang" }));
    expect(screen.getByRole("dialog", { name: "Pesan Produk" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nama Pemesan")).toHaveValue("Budi Mahasiswa");

    fireEvent.click(screen.getByRole("button", { name: "Tambah jumlah" }));
    expect(screen.getByRole("button", { name: /Buat Pesanan/i })).toHaveTextContent("Rp 36.000");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(viewButton).toHaveFocus();
  });

  it("filters batches closing today with the Tutup Hari Ini tab", () => {
    const soonToday = new Date(Date.now() + 60 * 60 * 1000);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 0, 0);
    const todayIso = (soonToday.getTime() <= endOfToday.getTime() ? soonToday : endOfToday).toISOString();

    const batches = [
      { ...batch, id: "today-batch", name: "PO Hari Ini", title: "PO Hari Ini", closes_at: todayIso },
      { ...batch, id: "future-batch", name: "PO Tahun Depan", title: "PO Tahun Depan", closes_at: "2027-01-01T10:00:00.000Z" },
      { ...batch, id: "past-batch", name: "PO Lewat", title: "PO Lewat", closes_at: new Date(Date.now() - 3600000).toISOString() },
    ];

    render(<OpenPoClient initialBatches={batches} />);
    fireEvent.click(screen.getByRole("button", { name: "Tutup Hari Ini" }));

    expect(screen.getAllByText("PO Hari Ini").length).toBeGreaterThan(0);
    expect(screen.queryByText("PO Tahun Depan")).not.toBeInTheDocument();
    expect(screen.queryByText("PO Lewat")).not.toBeInTheDocument();
  });

  it("persists favorite Open PO items in localStorage", () => {
    render(<OpenPoClient initialBatches={[batch]} />);
    fireEvent.click(screen.getByRole("button", { name: "Simpan ke favorit" }));
    expect(JSON.parse(localStorage.getItem("kk_open_po_favorites") || "{}")).toEqual({ "batch-1": true });
  });
});
