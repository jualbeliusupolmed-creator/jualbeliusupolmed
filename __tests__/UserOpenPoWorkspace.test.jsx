import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import UserOpenPoWorkspace from "../src/components/open-po/UserOpenPoWorkspace";

vi.mock("next/link", async () => {
  const React = await import("react");
  return {
    default: ({ children, ...props }) => React.createElement("a", props, children),
  };
});

vi.mock("@/components/DownloadPosterButton", () => ({
  default: () => null,
}));

const response = (data, ok = true, status = 200) =>
  Promise.resolve({
    ok,
    status,
    json: () => Promise.resolve(data),
  });

const mine = {
  profile: { name: "Akun Uji", campus: "USU" },
  batches: [
    {
      id: "batch-1",
      title: "Paket makan siang",
      status: "open",
      price_idr: 18000,
      quota: 10,
      reserved_count: 2,
      closes_at: "2027-01-01T10:00:00.000Z",
      pickup_point: "Perpustakaan",
      pickup_note: "Ambil jam 12",
      product: { name: "Paket makan siang", campus: "USU", unit: "paket", category: "Makanan", description: "Enak" },
    },
  ],
  incoming: [
    {
      id: "order-1",
      status: "pending",
      buyer_name: "Pembeli Uji",
      buyer_wa: null,
      quantity: 2,
      unit_price_idr: 18000,
      total_idr: 36000,
      created_at: "2026-11-28T08:00:00.000Z",
      batch: {
        title: "Paket makan siang",
        pickup_point: "Perpustakaan",
        product: { name: "Paket makan siang", unit: "paket" },
      },
    },
  ],
  outgoing: [],
};

function mockLoadedWorkspace() {
  vi.stubGlobal(
    "fetch",
    vi.fn((url) => {
      if (url === "/api/open-po/mine") return response(mine);
      if (url === "/api/kampus") return response({ campuses: [{ id: "usu", shortName: "USU" }] });
      return response({});
    })
  );
}

describe("UserOpenPoWorkspace", () => {
  beforeEach(mockLoadedWorkspace);
  afterEach(() => vi.unstubAllGlobals());

  it("shows actual PO quota and computed management summaries", async () => {
    render(<UserOpenPoWorkspace embedded />);

    expect(await screen.findByText("2 dari 10 kuota terpesan, 8 tersisa")).toBeInTheDocument();
    expect(screen.getByText("PO Aktif")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "2 dari 10 kuota sudah dipesan" })).toHaveAttribute(
      "aria-valuenow",
      "2"
    );
  });

  it("switches between PO Saya, Pesanan Masuk, and Saya Memesan tabs", async () => {
    render(<UserOpenPoWorkspace embedded />);

    fireEvent.click(await screen.findByRole("button", { name: "Pesanan Masuk (1)" }));
    expect(await screen.findByText(/Pembeli: Pembeli Uji/)).toBeInTheDocument();
    expect(screen.getByText("Menunggu konfirmasi")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Saya Memesan (0)" }));
    expect(await screen.findByText("Belum ada pesanan")).toBeInTheDocument();
  });

  it("walks through the 3-step Open PO creation wizard and supports Duplikasi PO", async () => {
    render(<UserOpenPoWorkspace embedded />);

    fireEvent.click(await screen.findByRole("button", { name: "Duplikasi PO" }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Informasi Produk" })).toBeInTheDocument();
    });
    expect(screen.getByLabelText("Nama produk")).toHaveValue("Paket makan siang");

    fireEvent.click(screen.getByRole("button", { name: "Lanjutkan" }));
    expect(await screen.findByRole("heading", { name: "Pengaturan Pemesanan" })).toBeInTheDocument();
    expect(screen.getByLabelText("Lokasi & jadwal pengambilan")).toHaveValue("Perpustakaan");

    fireEvent.click(screen.getByRole("button", { name: "Lanjutkan" }));
    expect(await screen.findByRole("heading", { name: "Preview & Terbitkan Open PO" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Terbitkan Open PO" })).toBeInTheDocument();
  });

  it("announces loading and provides a retry action when loading fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url) =>
        url === "/api/open-po/mine"
          ? new Promise(() => {})
          : response({ campuses: [] })
      )
    );
    const loadingView = render(<UserOpenPoWorkspace embedded />);
    expect(screen.getByRole("status")).toHaveTextContent("Memuat Open PO dan pesanan");
    loadingView.unmount();

    vi.stubGlobal(
      "fetch",
      vi.fn((url) =>
        url === "/api/open-po/mine"
          ? response({ error: "Layanan sibuk." }, false, 503)
          : response({ campuses: [] })
      )
    );
    render(<UserOpenPoWorkspace embedded />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Layanan sibuk.");
    expect(screen.getByRole("button", { name: "Coba lagi" })).toBeInTheDocument();
  });
});
