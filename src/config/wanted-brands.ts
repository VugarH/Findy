import { foldForMatching } from "@/lib/text";

export interface WantedBrand {
  name: string;
  /** Other ways people type it. */
  aliases?: string[];
  /** Also an ordinary word ("mango"): only a search for the name alone means the brand. */
  aloneOnly?: boolean;
}

/**
 * Brands and stores people look for that we may not have yet. A search for one
 * we have nothing from says so above the results, and Admin → Analytics counts
 * these searches. Once its products are live, both stop by themselves
 * (modules/search/wanted.ts), so a connected brand can stay on the list.
 * Mavi is left out on purpose: "mavi" is the colour blue.
 */
export const WANTED_BRANDS: WantedBrand[] = [
  { name: "Zara", aliases: ["зара"] },
  { name: "Massimo Dutti", aliases: ["massimo", "massimodutti", "массимо дутти"] },
  { name: "Bershka", aliases: ["bershca", "бершка"] },
  { name: "Pull&Bear", aliases: ["pull and bear", "pullbear", "pull bear"] },
  { name: "Stradivarius", aliases: ["страдивариус"] },
  { name: "Oysho" },
  { name: "H&M", aliases: ["hm", "h and m", "h m"] },
  { name: "Mango", aliases: ["манго"], aloneOnly: true },
  { name: "Terranova", aliases: ["терранова"] },
  { name: "LC Waikiki", aliases: ["lcw", "waikiki", "lcwaikiki", "вайкики"] },
  { name: "Koton", aliases: ["котон"] },
  { name: "DeFacto", aliases: ["de facto", "дефакто"] },
  { name: "Penti" },
  { name: "Uniqlo" },
  { name: "Sinsay" },
  { name: "Reserved", aloneOnly: true },
  { name: "Marks & Spencer", aliases: ["marks and spencer", "marks spencer"] },
  { name: "Victoria's Secret", aliases: ["victoria secret", "victorias secret"] },
  { name: "Decathlon" },
  { name: "IKEA", aliases: ["икеа"] },
  { name: "Sephora", aliases: ["сефора"] },
  { name: "Shein" },
  { name: "Trendyol", aliases: ["трендиол"] },
  { name: "FLO", aloneOnly: true },
  { name: "Boyner" },
];

/** Folded words with single spaces around them, so only whole words match: "zara" is not in "zaragoza" or "izara". */
const words = (text: string) => ` ${foldForMatching(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

const SPELLINGS = WANTED_BRANDS.map((brand) => ({ brand, forms: [brand.name, ...(brand.aliases ?? [])].map(words) }));

/** The wanted brand a search names, in any position ("zara kurtka"). */
export function wantedBrandIn(query: string): WantedBrand | null {
  const text = words(query);
  return SPELLINGS.find(({ brand, forms }) => forms.some((form) => (brand.aloneOnly ? text === form : text.includes(form))))?.brand ?? null;
}
