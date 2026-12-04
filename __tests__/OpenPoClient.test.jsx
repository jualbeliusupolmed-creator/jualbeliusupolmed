import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import OpenPoClient from "../src/app/open-po/OpenPoClient";

vi.mock("next/link", async () => {
  const React = await import("react");
  return {
    default: ({ children, ...props }) => React.createElement("a", props, children),
  };
});

const batch = {
  id: "batch-1",
  title: "Paket makan siang",
  name: "Paket makan siang",
  category: "Makanan",
  price: 18000,
  quota: 10,
  reserved: 2,
  closes_at: "2027-01-01T10:00:00.000Z",
  pickup_point: "Perpustakaan",
  seller_name: "Penjual",
  campus: "USU",
  unit: "paket",
  description: "Paket makan siang untuk mahasiswa.",
};

describe("OpenPoClient", () => {
  it("distinguishes an empty active catalog from filters with no matches", () => {
    const { rerender } = render(<OpenPoClient initialBatches={[]} />);

    expect(screen.getByText("Belum ada batch Open PO aktif")).toBeInTheDocument();

    rerender(<OpenPoClient initialBatches={[batch]} />);
    const mobileCategories = within(
      screen.getByRole("group", { name: "Kategori Open PO" })
    );
    fireEvent.click(mobileCategories.getByRole("button", { name: "Minuman" }));

    expect(screen.getByText("Belum ada batch yang cocok")).toBeInTheDocument();
  });

  it("uses the batch quota to show an accessible progress value", () => {
    render(<OpenPoClient initialBatches={[batch]} />);

    expect(
      screen.getByRole("progressbar", { name: "2 dari 10 slot sudah dipesan" })
    ).toHaveAttribute("aria-valuenow", "2");
    expect(screen.getByText("2 dari 10 slot dipesan")).toBeInTheDocument();
  });

  it("opens a named reservation dialog and closes it with Escape", () => {
    render(<OpenPoClient initialBatches={[batch]} isAuthenticated />);
    const reserveButton = screen.getByRole("button", { name: "Pesan slot" });

    fireEvent.click(reserveButton);
    expect(screen.getByRole("dialog", { name: batch.title })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(reserveButton).toHaveFocus();
  });

  it("filters batches closing today with the Tutup Hari Ini tab", () => {
    const soonToday = new Date(Date.now() + 60 * 60 * 1000);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 0, 0);
    const todayIso = (soonToday.getTime() <= endOfToday.getTime() ? soonToday : endOfToday).toISOString();

    const batches = [
      { ...batch, id: "today-batch", title: "PO Hari Ini", closes_at: todayIso },
      { ...batch, id: "future-batch", title: "PO Tahun Depan", closes_at: "2027-01-01T10:00:00.000Z" },
      { ...batch, id: "past-batch", title: "PO Lewat", closes_at: new Date(Date.now() - 3600000).toISOString() },
    ];

    render(<OpenPoClient initialBatches={batches} />);
    fireEvent.click(screen.getByRole("button", { name: "Tutup Hari Ini" }));

    expect(screen.getAllByText("PO Hari Ini").length).toBeGreaterThan(0);
    expect(screen.queryByText("PO Tahun Depan")).not.toBeInTheDocument();
    expect(screen.queryByText("PO Lewat")).not.toBeInTheDocument();
  });
});
