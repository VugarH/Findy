import { foldForMatching } from "@/lib/text";

/**
 * Brands most shoppers in Azerbaijan recognise. Their deals rank higher in
 * "Best deals" (modules/deals/scoring.ts); nothing is hidden or left out.
 * Curated, not measured: revise it from the site's own searches and clicks.
 */
const WELL_KNOWN_BRANDS = [
  // Sport and sneakers
  "adidas", "Nike", "Jordan", "Air Jordan", "Puma", "New Balance", "Converse", "Vans", "Reebok", "Asics", "Skechers",
  "Under Armour", "Salomon", "Hoka", "Fila", "Champion", "Hummel", "Crocs", "Birkenstock", "Timberland",
  "The North Face", "North Face", "Columbia",
  // Clothing
  "Zara", "Massimo Dutti", "Bershka", "Pull&Bear", "Stradivarius", "H&M", "Mango", "Terranova", "LC Waikiki", "Koton",
  "DeFacto", "Mavi", "Colin's", "Kiğılı", "Network", "Pierre Cardin", "U.S. Polo Assn.", "Levi's", "Gap", "Benetton",
  "Lacoste", "Tommy Hilfiger", "Tommy Jeans", "Calvin Klein", "Guess", "Hugo Boss", "Boss", "Hugo", "Michael Kors",
  "Emporio Armani", "Armani Exchange", "Armani", "Polo Ralph Lauren", "Ralph Lauren", "Diesel", "Steve Madden",
  // Luxury
  "Dior", "Chanel", "Gucci", "Prada", "Versace", "Hermès", "Louis Vuitton", "Burberry", "Yves Saint Laurent",
  "Givenchy", "Valentino", "Dolce&Gabbana", "Tom Ford", "Balenciaga",
  // Beauty
  "MAC", "M.A.C", "Clinique", "Estée Lauder", "Lancôme", "Clarins", "Shiseido", "NARS", "Fenty Beauty", "Rare Beauty",
  "Huda Beauty", "Nivea", "Neutrogena", "L'Oréal", "L'Oréal Professionnel", "Maybelline", "Flormar", "Golden Rose",
  "Farmasi", "KIKO Milano", "Kérastase", "Carolina Herrera", "Paco Rabanne", "Rabanne", "Jo Malone",
  // Electronics
  "Apple", "Samsung", "Xiaomi", "Redmi", "Honor", "Huawei", "Sony", "JBL", "Beats", "Lenovo", "HP", "Asus", "Dell",
  "Acer", "Logitech", "Dyson", "Philips", "Bosch", "Braun", "Tefal", "PlayStation", "Nintendo",
  // Watches, jewelry, home, toys
  "Casio", "G-Shock", "Seiko", "Tissot", "Swatch", "Fossil", "Daniel Wellington", "Pandora", "Swarovski",
  "Ray-Ban", "Stanley", "Karaca", "LEGO", "Barbie", "Hot Wheels",
];

/** "ADIDAS", "Levi’s" and "Pull & Bear" are the same brand however they are written. */
const key = (brand: string) => foldForMatching(brand).replace(/[^a-z0-9]/g, "");
const KEYS = new Set(WELL_KNOWN_BRANDS.map(key));

export function isWellKnownBrand(brand: string | null | undefined): boolean {
  return brand ? KEYS.has(key(brand)) : false;
}
