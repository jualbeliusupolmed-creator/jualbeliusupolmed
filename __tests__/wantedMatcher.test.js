import { describe, it, expect } from "vitest";
import { extractMatchTokens, findMatchingWantedRequests } from "../src/lib/wantedMatcher";

describe("wantedMatcher", () => {
  it("mengekstrak token bermakna dan menyaring stopword", () => {
    expect(extractMatchTokens("Dicari laptop ASUS Vivobook murah bekas USU")).toEqual([
      "laptop",
      "asus",
      "vivobook",
    ]);
  });

  it("mencocokkan iklan baru dengan WTB aktif yang relevan dan menghindari penjual sendiri", () => {
    const listing = {
      id: "list-1",
      title: "Laptop Asus Vivobook 14 RAM 8GB",
      description: "Kondisi mulus siap kuliah",
      campus: "USU",
      seller_wa: "6281111111111",
    };

    const wanted = [
      { id: "w1", title: "Cari laptop asus vivobook", campus: "USU", buyer_wa: "6282222222222", status: "active" },
      { id: "w2", title: "Laptop asus", campus: "USU", buyer_wa: "6281111111111", status: "active" }, // penjual sendiri
      { id: "w3", title: "Laptop asus vivobook", campus: "POLMED", buyer_wa: "6283333333333", status: "active" }, // beda kampus
      { id: "w4", title: "Sepatu lari Nike", campus: "USU", buyer_wa: "6284444444444", status: "active" }, // tidak cocok
      { id: "w5", title: "Butuh laptop asus", campus: "Semua", buyer_wa: "6285555555555", status: "active" }, // kampus Semua
    ];

    const matches = findMatchingWantedRequests(listing, wanted);
    expect(matches.map((m) => m.id)).toEqual(["w1", "w5"]);
  });

  it("melakukan deduplikasi per nomor WA pembeli", () => {
    const listing = {
      id: "list-2",
      title: "Kalkulator Ilmiah Casio FX-991EX",
      campus: "USU",
      seller_wa: "6281111111111",
    };
    const wanted = [
      { id: "w1", title: "Kalkulator Casio", campus: "USU", buyer_wa: "082222222222", status: "active" },
      { id: "w2", title: "Kalkulator Ilmiah Casio", campus: "USU", buyer_wa: "6282222222222", status: "active" },
    ];
    const matches = findMatchingWantedRequests(listing, wanted);
    expect(matches).toHaveLength(1);
  });
});
