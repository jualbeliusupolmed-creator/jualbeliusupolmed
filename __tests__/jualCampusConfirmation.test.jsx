import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const sesiState = {
  wa: "6281234567890",
  nama: "Penjual Uji",
  siap: true,
  profil: null,
  segarkan: vi.fn(async () => null),
  tunggu: vi.fn(async () => "6281234567890"),
};

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
    replace: vi.fn(),
  }),
}));

vi.mock("next/link", async () => {
  const React = await import("react");
  return {
    default: ({ children, ...props }) => React.createElement("a", props, children),
  };
});

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

vi.mock("@/components/SesiProvider", () => ({
  useSesi: () => sesiState,
}));

vi.mock("@/components/MediaUploader", () => ({
  default: () => null,
}));

vi.mock("@/components/OTPModal", () => ({
  default: () => null,
}));

vi.mock("@/components/QRISModal", () => ({
  default: () => null,
}));

import JualPage from "../src/app/jual/JualClient";

function jsonResponse(data, ok = true, status = 200) {
  return Promise.resolve({
    ok,
    status,
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
  });
}

describe("JualClient campus confirmation", () => {
  beforeEach(() => {
    localStorage.clear();
    sesiState.wa = "6281234567890";
    sesiState.nama = "Penjual Uji";
    sesiState.siap = true;
    sesiState.profil = null;
    sesiState.segarkan = vi.fn(async () => null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("hides campus warning when profile has home_university_id even if localStorage is Semua", async () => {
    localStorage.setItem("preferred_campus", "Semua");
    sesiState.profil = {
      wa: "6281234567890",
      phone_wa: "6281234567890",
      campus: "",
      home_university_id: "POLMED",
    };

    vi.stubGlobal(
      "fetch",
      vi.fn((url) => {
        if (String(url).startsWith("/api/listings")) return jsonResponse({ listings: [], profile: {} });
        if (url === "/api/config") return jsonResponse({ categories: [{ slug: "elektronik", name: "Elektronik" }], pricing: { freeMode: true } });
        return jsonResponse({});
      })
    );

    render(<JualPage />);

    await waitFor(() => {
      expect(localStorage.getItem("preferred_campus")).toBe("POLMED");
    });
    expect(screen.queryByText("Pilih kampus acuan sebelum memasang iklan")).not.toBeInTheDocument();
  });

  it("recovers campus via direct /api/profil check when SesiProvider cache is stale", async () => {
    sesiState.profil = { wa: "6281234567890", campus: null };

    vi.stubGlobal(
      "fetch",
      vi.fn((url) => {
        if (url === "/api/profil") {
          return jsonResponse({
            ok: true,
            profil: { wa: "6281234567890", campus: "USU", home_university_id: "usu" },
          });
        }
        if (String(url).startsWith("/api/listings")) return jsonResponse({ listings: [], profile: {} });
        if (url === "/api/config") return jsonResponse({ categories: [{ slug: "elektronik", name: "Elektronik" }], pricing: { freeMode: true } });
        return jsonResponse({});
      })
    );

    render(<JualPage />);

    await waitFor(() => {
      expect(localStorage.getItem("preferred_campus")).toBe("USU");
    });
    expect(sesiState.segarkan).toHaveBeenCalled();
    expect(screen.queryByText("Pilih kampus acuan sebelum memasang iklan")).not.toBeInTheDocument();
  });

  it("saves inline campus cleanly via PUT /api/profil and unblocks submission", async () => {
    sesiState.profil = { wa: "6281234567890", campus: null };
    const putCalls = [];

    vi.stubGlobal(
      "fetch",
      vi.fn((url, opts = {}) => {
        if (url === "/api/profil" && (!opts.method || opts.method === "GET")) {
          return jsonResponse({ ok: true, profil: { wa: "6281234567890", campus: null } });
        }
        if (url === "/api/profil" && opts.method === "PUT") {
          putCalls.push(JSON.parse(opts.body));
          return jsonResponse({ ok: true, profil: { wa: "6281234567890", campus: "POLMED" } });
        }
        if (url === "/api/kampus") {
          return jsonResponse({
            campuses: [
              { id: "usu", shortName: "USU", name: "Universitas Sumatera Utara", provinceId: "sumatera-utara" },
              { id: "polmed", shortName: "POLMED", name: "Politeknik Negeri Medan", provinceId: "sumatera-utara" },
            ],
          });
        }
        if (String(url).startsWith("/api/listings")) return jsonResponse({ listings: [], profile: {} });
        if (url === "/api/config") return jsonResponse({ categories: [{ slug: "elektronik", name: "Elektronik" }], pricing: { freeMode: true } });
        return jsonResponse({});
      })
    );

    render(<JualPage />);

    const select = await screen.findByLabelText("Pilih kampus acuan");
    await waitFor(() => {
      expect(screen.getByRole("option", { name: /POLMED/ })).toBeInTheDocument();
    });
    fireEvent.change(select, { target: { value: "POLMED" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Kampus" }));

    await waitFor(() => {
      expect(screen.queryByText("Pilih kampus acuan sebelum memasang iklan")).not.toBeInTheDocument();
    });
    expect(putCalls).toEqual([
      {
        campus: "POLMED",
        home_university_id: "polmed",
        fyp_province_id: "sumatera-utara",
      },
    ]);
    expect(localStorage.getItem("preferred_campus")).toBe("POLMED");
    expect(localStorage.getItem("preferred_university_id")).toBe("polmed");
  });

  it("shows inline error alert if PUT /api/profil rejects campus save", async () => {
    sesiState.profil = { wa: "6281234567890", campus: null };

    vi.stubGlobal(
      "fetch",
      vi.fn((url, opts = {}) => {
        if (url === "/api/profil" && (!opts.method || opts.method === "GET")) {
          return jsonResponse({ ok: true, profil: { wa: "6281234567890", campus: null } });
        }
        if (url === "/api/profil" && opts.method === "PUT") {
          return jsonResponse(
            { error: "Akun mahasiswa terverifikasi hanya dapat memakai marketplace di provinsi kampus terverifikasinya." },
            false,
            403
          );
        }
        if (url === "/api/kampus") {
          return jsonResponse({
            campuses: [{ id: "usu", shortName: "USU", name: "Universitas Sumatera Utara", provinceId: "sumatera-utara" }],
          });
        }
        if (String(url).startsWith("/api/listings")) return jsonResponse({ listings: [], profile: {} });
        if (url === "/api/config") return jsonResponse({ categories: [{ slug: "elektronik", name: "Elektronik" }], pricing: { freeMode: true } });
        return jsonResponse({});
      })
    );

    render(<JualPage />);

    await waitFor(() => {
      expect(screen.getByRole("option", { name: /USU/ })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Kampus" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Akun mahasiswa terverifikasi hanya dapat memakai marketplace/i
    );
    expect(screen.getByText("Pilih kampus acuan sebelum memasang iklan")).toBeInTheDocument();
  });

  it("recovers gracefully on 401 by persisting preferred campus locally for session", async () => {
    sesiState.profil = { wa: "6281234567890", campus: null };

    vi.stubGlobal(
      "fetch",
      vi.fn((url, opts = {}) => {
        if (url === "/api/profil" && (!opts.method || opts.method === "GET")) {
          return jsonResponse({ error: "Belum masuk." }, false, 401);
        }
        if (url === "/api/profil" && opts.method === "PUT") {
          return jsonResponse({ error: "Belum masuk." }, false, 401);
        }
        if (url === "/api/kampus") {
          return jsonResponse({
            campuses: [{ id: "usu", shortName: "USU", name: "Universitas Sumatera Utara", provinceId: "sumatera-utara" }],
          });
        }
        if (String(url).startsWith("/api/listings")) return jsonResponse({ listings: [], profile: {} });
        if (url === "/api/config") return jsonResponse({ categories: [{ slug: "elektronik", name: "Elektronik" }], pricing: { freeMode: true } });
        return jsonResponse({});
      })
    );

    render(<JualPage />);

    await waitFor(() => {
      expect(screen.getByRole("option", { name: /USU/ })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Kampus" }));

    await waitFor(() => {
      expect(screen.queryByText("Pilih kampus acuan sebelum memasang iklan")).not.toBeInTheDocument();
    });
    expect(localStorage.getItem("preferred_campus")).toBe("USU");
  });

  it("loads /api/kampus immediately if POST /api/listings returns 409 campus error after initial load", async () => {
    sesiState.profil = { wa: "6281234567890", campus: "USU", home_university_id: "usu" };

    vi.stubGlobal(
      "fetch",
      vi.fn((url, opts = {}) => {
        if (url === "/api/listings" && opts.method === "POST") {
          return jsonResponse({ error: "Pilih universitas acuan di profil sebelum memasang barang." }, false, 409);
        }
        if (url === "/api/kampus") {
          return jsonResponse({
            campuses: [
              { id: "usu", shortName: "USU", name: "Universitas Sumatera Utara", provinceId: "sumatera-utara" },
              { id: "polmed", shortName: "POLMED", name: "Politeknik Negeri Medan", provinceId: "sumatera-utara" },
            ],
          });
        }
        if (String(url).startsWith("/api/listings")) return jsonResponse({ listings: [], profile: {} });
        if (url === "/api/config") return jsonResponse({ categories: [{ slug: "elektronik", name: "Elektronik" }], pricing: { freeMode: true } });
        return jsonResponse({});
      })
    );

    render(<JualPage />);

    // Initially no warning banner because profil had USU
    expect(screen.queryByText("Pilih kampus acuan sebelum memasang iklan")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Nama Barang/i), { target: { value: "Jaket Himpunan Mulus" } });
    fireEvent.change(screen.getByLabelText(/Harga/i), { target: { value: "85000" } });
    fireEvent.change(screen.getByLabelText(/Nama Penjual/i), { target: { value: "Penjual Uji" } });
    fireEvent.change(screen.getByLabelText(/WhatsApp/i), { target: { value: "081234567890" } });

    const submitButtons = screen.getAllByRole("button", { name: /Terbitkan Barang/i });
    fireEvent.click(submitButtons[0]);

    // Warning opens and /api/kampus options load cleanly (not stuck on "Memuat daftar kampus…")
    expect(await screen.findByText("Pilih kampus acuan sebelum memasang iklan")).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: /POLMED/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan Kampus" })).not.toBeDisabled();
  });

  it("does not pop open campus warning banner for HTTP 400 validation/constraint errors", async () => {
    sesiState.profil = { wa: "6281234567890", campus: "USU", home_university_id: "usu" };

    vi.stubGlobal(
      "fetch",
      vi.fn((url, opts = {}) => {
        if (url === "/api/listings" && opts.method === "POST") {
          return jsonResponse(
            { error: "Sebagian data iklan tidak sesuai format atau batas sistem." },
            false,
            400
          );
        }
        if (String(url).startsWith("/api/listings")) return jsonResponse({ listings: [], profile: {} });
        if (url === "/api/config") return jsonResponse({ categories: [{ slug: "elektronik", name: "Elektronik" }], pricing: { freeMode: true } });
        return jsonResponse({});
      })
    );

    render(<JualPage />);

    fireEvent.change(screen.getByLabelText(/Nama Barang/i), { target: { value: "Barang Uji" } });
    fireEvent.change(screen.getByLabelText(/Harga/i), { target: { value: "50000" } });
    fireEvent.change(screen.getByLabelText(/Nama Penjual/i), { target: { value: "Penjual Uji" } });
    fireEvent.change(screen.getByLabelText(/WhatsApp/i), { target: { value: "081234567890" } });

    fireEvent.click(screen.getAllByRole("button", { name: /Terbitkan Barang/i })[0]);

    expect(await screen.findByText("Sebagian data iklan tidak sesuai format atau batas sistem.")).toBeInTheDocument();
    expect(screen.queryByText("Pilih kampus acuan sebelum memasang iklan")).not.toBeInTheDocument();
  });
});
