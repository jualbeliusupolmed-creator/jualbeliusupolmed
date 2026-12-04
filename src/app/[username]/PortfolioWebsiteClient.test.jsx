import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import PortfolioWebsiteClient from "./PortfolioWebsiteClient";

describe("PortfolioWebsiteClient empty profile", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("omits sample imagery, greetings, and links to empty sections", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
      })
    );

    const { container } = render(
      <PortfolioWebsiteClient
        portfolio={{
          username: "portfolio-empty-test",
          full_name: "Test Student",
          theme: "emerald-campus",
          mosaic: {},
          expertise: [],
          experiences: [],
          projects: [],
          services: [],
          gallery: [],
          socials: {},
        }}
      />
    );

    const navigation = screen.getByRole("navigation", {
      name: "Navigasi Portofolio",
    });

    expect(screen.queryByText("Halo, Itu Aku —")).not.toBeInTheDocument();
    expect(screen.queryByText("Buka Galeri")).not.toBeInTheDocument();
    expect(within(navigation).queryByRole("link", { name: "About" })).not.toBeInTheDocument();
    expect(
      within(navigation).queryByRole("link", { name: "Portofolio" })
    ).not.toBeInTheDocument();
    expect(container.querySelectorAll('img[src*="images.unsplash.com"]')).toHaveLength(0);
  });
});
