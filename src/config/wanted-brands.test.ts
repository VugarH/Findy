import { describe, expect, it } from "vitest";
import { wantedBrandIn } from "./wanted-brands";

describe("wantedBrandIn", () => {
  it.each([
    ["zara", "Zara"],
    ["ZARA kurtka", "Zara"],
    ["зара", "Zara"],
    ["h&m", "H&M"],
    ["H & M don", "H&M"],
    ["hm", "H&M"],
    ["lcw", "LC Waikiki"],
    ["pull & bear", "Pull&Bear"],
    ["Mango", "Mango"],
  ])("%s → %s", (query, name) => expect(wantedBrandIn(query)?.name).toBe(name));

  it.each(["zaragoza", "izara", "mango body butter", "mavi cins", "nike", "", "&"])("%s names none", (query) => {
    expect(wantedBrandIn(query)).toBeNull();
  });
});
