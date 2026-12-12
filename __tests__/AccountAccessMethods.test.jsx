import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AccountAccessMethods from "@/components/dashboard/AccountAccessMethods";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({ auth: { signInWithOAuth: vi.fn() } }),
}));

describe("AccountAccessMethods", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows Terverifikasi OTP when profile has wa_verified=true", () => {
    render(
      <AccountAccessMethods
        profil={{
          wa: "082274348630",
          nomor: "082274348630",
          wa_verified: true,
          peran: { tanpaNomor: false },
        }}
      />
    );

    expect(screen.getByText("082274348630")).toBeInTheDocument();
    expect(screen.getByText("Terverifikasi OTP")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Verifikasi OTP" })).not.toBeInTheDocument();
  });

  it("shows Belum verifikasi OTP and inline OTP flow when number exists with wa_verified=false", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AccountAccessMethods
        profil={{
          wa: "082274348630",
          nomor: "082274348630",
          wa_verified: false,
          peran: { tanpaNomor: false },
        }}
      />
    );

    expect(screen.getByText("Belum verifikasi OTP")).toBeInTheDocument();
    const btn = screen.getByRole("button", { name: "Verifikasi OTP" });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/auth/otp/send",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ wa: "082274348630" }),
        })
      );
    });

    expect(screen.getByLabelText("Kode OTP WhatsApp")).toBeInTheDocument();
  });
});
