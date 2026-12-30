import { prospectTerm } from "./offers";
import { fold } from "./topics";

export type Offer = {
  name: string;
  brand: string | null;
  price: number;
  /** Grundpreis je Einheit, zum Beispiel je kg. */
  unitPrice: number | null;
  unit: string | null;
  /** Zum Beispiel 2 und 3 für „2 für 3,00 €“. */
  bundle: { quantity: number; price: number } | null;
  chain: string;
  from: string | null;
  until: string | null;
  url: string | null;
};

const stem = (word: string) => (word.length > 4 ? word.replace(/(en|er|es|e|n|s)$/, "") : word);
const stems = (text: string) =>
  fold(text)
    .replace(/(katzen|hunde)(?:nass|trocken)futter/g, "$1futter")
    .split(/[^\p{L}\d-]+/u)
    .filter(Boolean)
    .map(stem);

// Gleiches Wort, andere Ware. Gilt nicht, wenn der Zusatz selbst auf der Liste steht.
const OTHER_GOODS = new Map(
  Object.entries({
    Brot: /russisch|chips|backmischung/,
    Brötchen: /\bmini\b|chips/,
    Kaffee: /stick|\d ?in ?1|likor/,
    Olivenöl: /spray/,
    Tomaten: /stuckig|passiert|gehackt|geschalt|getrocknet/,
  }).map(([word, pattern]) => [stem(fold(word)), pattern]),
);

/** Ganze Wörter und der hintere Teil von „H-Milch“, aber nicht „Milch-Schnitte“ oder „Kräuterbutter“. */
const has = (words: string[], word: string) => words.some((w) => w === word || w.endsWith(`-${word}`));

export function matches(term: string, offer: Pick<Offer, "name" | "brand">): boolean {
  const wanted = stems(term);
  // Vor der Menge steht die Ware, dahinter die Sorte: „Baguette 160 g, Kräuterbutter“.
  const head = offer.name.split(/,|\s\d/)[0]!;
  const main = stems(`${offer.brand ?? ""} ${head}`);
  const all = stems(`${offer.brand ?? ""} ${offer.name}`);
  const otherGoods = wanted.some((w) => {
    const pattern = OTHER_GOODS.get(w);
    return pattern?.test(fold(offer.name)) && !pattern.test(fold(term));
  });
  return !otherGoods && wanted.length > 0 && wanted.every((w) => has(all, w)) && wanted.some((w) => has(main, w));
}

/** Nach Grundpreis, wenn alle vergleichbar sind, sonst nach Preis. Bei Gleichstand der schlichtere Name. */
function cheapestFirst(offers: Offer[]): Offer[] {
  const comparable = offers.every((o) => o.unitPrice !== null && o.unit !== null && o.unit === offers[0]!.unit);
  const cost = (o: Offer) => (comparable ? o.unitPrice! : o.price);
  return offers.toSorted((a, b) => cost(a) - cost(b) || a.price - b.price || a.name.length - b.name.length);
}

/** Je Kette das günstigste Angebot, das heute gilt, insgesamt höchstens zwei. */
export function bestOffers(itemName: string, offers: Offer[], today: string): Offer[] {
  const term = prospectTerm(itemName);
  const found = offers.filter(
    (o) => (!o.from || o.from <= today) && (!o.until || o.until >= today) && matches(term, o),
  );
  const chains = [...new Set(found.map((o) => o.chain))];
  return cheapestFirst(chains.map((chain) => cheapestFirst(found.filter((o) => o.chain === chain))[0]!)).slice(0, 2);
}
