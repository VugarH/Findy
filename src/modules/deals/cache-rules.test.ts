import { describe, expect, it } from "vitest";
import { cacheKeyOf, isCommonFresh, isCommonList } from "./cache-rules";

describe("what the deal pages keep between visits", () => {
  it("keeps the first pages of plain lists", () => {
    expect(isCommonList({})).toBe(true);
    expect(isCommonList({ category: "shoes", brands: ["adidas"], sort: "discount", limit: 20, offset: 80 })).toBe(true);
    expect(isCommonFresh({ categories: ["shoes"], limit: 20, offset: 0 })).toBe(true);
  });

  it("does not keep personal or rare ones", () => {
    expect(isCommonList({ productIds: ["a"] })).toBe(false);
    expect(isCommonList({ priceMin: 10 })).toBe(false);
    expect(isCommonList({ brands: ["nike", "puma"] })).toBe(false);
    expect(isCommonList({ limit: 20, offset: 100 })).toBe(false);
    expect(isCommonFresh({ query: "nike" })).toBe(false);
  });

  it("never mixes up two different lists", () => {
    expect(cacheKeyOf({ category: "shoes", limit: 20 })).toBe(cacheKeyOf({ limit: 20, brands: undefined, stores: [], category: "shoes" }));
    const keys = [{}, { brands: ["nike"] }, { stores: ["nike"] }, { category: "shoes" }, { category: "shoes", offset: 20 }].map(cacheKeyOf);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
