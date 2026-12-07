import { beforeEach, describe, expect, it } from "vitest";
import {
  createBusMarkerElement,
  createBusPopupElement,
  createCompactBusMarkerElement,
  createCompactBusPopupElement,
  createMapTooltip,
  createStopMarkerElement,
  createStopPopupElement,
} from "./mapDom";

describe("LINUSKU map DOM content", () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  it("renders bus and stop values as text rather than markup", () => {
    const payload = '<img src=x onerror="alert(1)"><script>alert(1)</script>';
    const popup = createBusPopupElement(
      { name: payload, busId: payload, speedKmh: 14, occupancy: "low" },
      "Lega",
      { stop: { name: payload } },
      3
    );
    const tooltip = createMapTooltip(payload);

    expect(popup.querySelector("img, script")).toBeNull();
    expect(tooltip.querySelector("img, script")).toBeNull();
    expect(popup.textContent).toContain(payload);
    expect(tooltip.textContent).toBe(payload);
  });

  it("keeps bus marker assets fixed while treating the bus ID as text", () => {
    const payload = '"><svg onload="alert(1)">';
    const marker = createBusMarkerElement({ busId: payload }, "#10b981");

    expect(marker.querySelector("svg, script")).toBeNull();
    expect(marker.querySelector("img")?.getAttribute("src")).toBe("/linus-maskot.svg");
    expect(marker.querySelector("img")?.getAttribute("alt")).toBe(payload);
    expect(marker.textContent).toBe(payload);
  });

  it("renders Leaflet bus and stop values as text nodes", () => {
    const payload = '<img src=x onerror="alert(1)"><script>alert(1)</script>';
    const busMarker = createCompactBusMarkerElement(payload);
    const busPopup = createCompactBusPopupElement(
      { name: payload, busId: payload },
      { label: payload, bg: "#d1fae5", color: "#065f46" },
      payload
    );
    const stopMarker = createStopMarkerElement();
    const stopPopup = createStopPopupElement({ name: payload, area: payload });

    expect(busMarker.querySelector("img, script")).toBeNull();
    expect(busMarker.textContent).toBe(payload);
    expect(busPopup.querySelector("img, script")).toBeNull();
    expect(busPopup.textContent).toContain(payload);
    expect(stopMarker.querySelector("img, script")).toBeNull();
    expect(stopPopup.querySelector("img, script")).toBeNull();
    expect(stopPopup.textContent).toContain(payload);
  });
});
