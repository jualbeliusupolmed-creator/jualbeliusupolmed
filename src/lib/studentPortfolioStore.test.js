import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseAdmin", () => ({
  getAdminClient: vi.fn(() => null),
}));

import {
  getPortfolioByUsername,
  upsertStudentPortfolio,
} from "@/lib/studentPortfolioStore";

describe("student portfolio store", () => {
  it("does not expose demo seed content or reuse it for a new owner", async () => {
    expect(await getPortfolioByUsername("budi")).toBeNull();
    expect(
      await getPortfolioByUsername("budi", { includeUnpublished: true })
    ).toBeNull();

    const { portfolio } = await upsertStudentPortfolio({
      username: "budi",
      full_name: "Budi Baru",
    });

    expect(portfolio.full_name).toBe("Budi Baru");
    expect(portfolio.bio).toBe("");
    expect(portfolio.expertise).toEqual([]);
    expect(portfolio.experiences).toEqual([]);
    expect(portfolio.projects).toEqual([]);
    expect(portfolio.services).toEqual([]);
    expect(portfolio.gallery).toEqual([]);
    expect(portfolio.is_published).toBe(false);
    expect(await getPortfolioByUsername("budi")).toBeNull();
  });

  it("uses explicit empty arrays to clear previously saved entries", async () => {
    await upsertStudentPortfolio({
      username: "portfolio-clear-test",
      full_name: "Test Portfolio",
      projects: [{ title: "Existing project" }],
    });

    const { portfolio } = await upsertStudentPortfolio({
      username: "portfolio-clear-test",
      full_name: "Test Portfolio",
      projects: [],
    });

    expect(portfolio.projects).toEqual([]);
  });
});
