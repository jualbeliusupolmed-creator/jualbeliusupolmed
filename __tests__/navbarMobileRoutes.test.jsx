import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

let mockPathname = "/jual-beli";
let mockSearch = "";
const mockPush = vi.fn();
const mockSegarkan = vi.fn(async () => null);

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(mockSearch),
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("next/link", async () => {
  const React = await import("react");
  return {
    default: ({ children, ...props }) => React.createElement("a", props, children),
  };
});

vi.mock("@/components/SesiProvider", () => ({
  useSesi: () => ({
    wa: "",
    nama: "",
    profil: null,
    keluar: vi.fn(),
    segarkan: mockSegarkan,
  }),
}));

vi.mock("@/components/KampusKitaMark", () => ({
  default: () => null,
}));

vi.mock("@/components/NotificationCenter", () => ({
  default: () => null,
}));

vi.mock("@/components/QuickSearchSheet", () => ({
  default: () => null,
}));

vi.mock("@/components/OTPModal", () => ({
  default: ({ isOpen }) => (isOpen ? <div role="dialog" aria-label="Modal Login OTP" /> : null),
}));

import BottomNavbar from "../src/components/BottomNavbar";
import Navbar from "../src/components/Navbar";

describe("Mobile Navbar & BottomNavbar on /jual-beli and Profil login", () => {
  beforeEach(() => {
    mockPathname = "/jual-beli";
    localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve({ ok: true, json: async () => ({}) }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders BottomNavbar on /jual-beli and hides it on /jual and /produk/[slug]", () => {
    mockPathname = "/jual-beli";
    const { rerender } = render(<BottomNavbar />);
    expect(screen.getByRole("complementary", { name: "Navigasi Bawah Mobile" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Chat" })).toHaveAttribute("href", "/chat");

    mockPathname = "/jual";
    rerender(<BottomNavbar />);
    expect(screen.queryByRole("complementary", { name: "Navigasi Bawah Mobile" })).not.toBeInTheDocument();

    mockPathname = "/produk/gitar-123";
    rerender(<BottomNavbar />);
    expect(screen.queryByRole("complementary", { name: "Navigasi Bawah Mobile" })).not.toBeInTheDocument();

    mockPathname = "/chat";
    mockSearch = "";
    rerender(<BottomNavbar />);
    expect(screen.getByRole("complementary", { name: "Navigasi Bawah Mobile" })).toBeInTheDocument();

    mockSearch = "global=1";
    rerender(<BottomNavbar />);
    expect(screen.queryByRole("complementary", { name: "Navigasi Bawah Mobile" })).not.toBeInTheDocument();
  });

  it("renders mobile header on /jual-beli and opens OTPModal when Profil button is clicked while logged out", async () => {
    mockPathname = "/jual-beli";
    render(<Navbar />);

    const profilBtn = screen.getByRole("button", { name: "Profil" });
    expect(profilBtn).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Modal Login OTP" })).not.toBeInTheDocument();

    fireEvent.click(profilBtn);
    expect(await screen.findByRole("dialog", { name: "Modal Login OTP" })).toBeInTheDocument();
  });
});
