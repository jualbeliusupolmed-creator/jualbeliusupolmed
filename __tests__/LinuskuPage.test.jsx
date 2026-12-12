import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import LinuskuPage from "../src/app/linusku/page";

vi.mock("next/dynamic", () => ({
  default: () => function MockMap() {
    return <div data-testid="mock-linus-map" />;
  },
}));

vi.mock("@/lib/linuskuSupabase", () => ({
  isSupabaseConfigured: false,
  getSupabaseClient: () => null,
}));

describe("LinuskuPage everyday UX", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) => {
        const path = String(url);
        if (path.includes("/positions")) return { ok: true, json: async () => ({ buses: [] }) };
        if (path.includes("/feed")) return { ok: true, json: async () => ({ posts: [], nextCursor: null }) };
        if (path.includes("/route")) return { ok: true, json: async () => ({ points: [] }) };
        if (path.includes("/stops")) return { ok: true, json: async () => ({ stops: [] }) };
        if (path.includes("/settings")) return { ok: true, json: async () => ({ settings: {} }) };
        return { ok: true, json: async () => ({}) };
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows plain-language Bus Kampus USU status, hides capacity controls until sharing, and switches cleanly to Kabar Bus", async () => {
    render(<LinuskuPage />);

    expect(screen.getByText("Bus Kampus USU")).toBeInTheDocument();
    expect(screen.getAllByText(/Jadwal 07:00–17:00 WIB/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Lagi naik bus sekarang?").length).toBeGreaterThan(0);
    expect(screen.getByText("Mau naik dari halte mana?")).toBeInTheDocument();

    // Capacity buttons stay collapsed when the user is just waiting at a stop
    expect(screen.queryByRole("button", { name: "Lega" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Kabar Bus/i }));
    expect(screen.getAllByText("Kabar Kondisi Bus").length).toBeGreaterThan(0);
  });
});
