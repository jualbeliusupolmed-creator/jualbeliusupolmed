import { describe, expect, it } from "vitest";
import { buildPublicPromoSlides } from "./bannerSlides";

describe("buildPublicPromoSlides", () => {
  it("uses site banner settings when no custom slide list is configured", () => {
    const slides = buildPublicPromoSlides({
      site: {
        promoBannerEnabled: true,
        promoBannerTitle: "Promo kampus",
        promoBannerHref: "/open-po",
      },
    });

    expect(slides[0]).toMatchObject({
      title: "Promo kampus",
      href: "/open-po",
    });
    expect(slides).toHaveLength(3);
  });

  it("keeps the web homepage behavior when the default banner is disabled", () => {
    expect(
      buildPublicPromoSlides({
        site: { promoBannerEnabled: false },
      })
    ).toEqual([]);
  });

  it("returns enabled, normalized public fields only for custom slides", () => {
    const slides = buildPublicPromoSlides({
      promoSlides: [
        {
          id: "visible",
          enabled: true,
          title: "Buka peta",
          href: "/linusku",
          secretNote: "not public",
        },
        {
          id: "hidden",
          enabled: false,
          title: "Disembunyikan",
          href: "/",
        },
      ],
    });

    expect(slides).toEqual([
      {
        id: "visible",
        enabled: true,
        badge: "",
        title: "Buka peta",
        subtitle: "",
        cta: "",
        href: "/linusku",
        imageUrl: "",
        theme: "default",
      },
    ]);
  });

  it("rejects unsafe destinations before exposing promo slides", () => {
    expect(() =>
      buildPublicPromoSlides({
        promoSlides: [
          {
            id: "unsafe",
            title: "Invalid link",
            href: "javascript:alert(1)",
          },
        ],
      })
    ).toThrow("Link tujuan banner harus diawali /, https://, atau http://.");
  });
});
