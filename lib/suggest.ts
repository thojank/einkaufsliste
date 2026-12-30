import { CATALOG_ITEMS, type Suggestion } from "./catalog";
import { fold } from "./topics";

export type Product = Suggestion & { aliases: string[]; uses: number };

/** Der Teil hinter dem letzten Komma oder „und“, denn nur der wird gerade getippt. */
export function currentPart(input: string): { before: string; part: string } {
  const before = /^.*(?:[,;]\s*|\s+und\s+)/iu.exec(input)?.[0] ?? "";
  return { before, part: input.slice(before.length) };
}

/** 0 = Anfang des Namens, 1 = Anfang eines Wortes, 2 = im Wort, sonst kein Treffer. */
function quality(candidate: string, query: string): number {
  const text = fold(candidate);
  if (text.startsWith(query)) return 0;
  if (text.split(/[^\p{L}\d]+/u).some((word) => word.startsWith(query))) return 1;
  return query.length >= 3 && text.includes(query) ? 2 : 3;
}

/** Eigene Artikel zuerst, die häufigsten oben, danach der allgemeine Katalog. */
export function suggest(input: string, products: Product[], limit = 6): Suggestion[] {
  const query = fold(currentPart(input).part);
  if (!query) return [];
  const known = new Set(products.flatMap((p) => [fold(p.name), ...p.aliases.map(fold)]));
  const candidates = [
    ...products.map((p) => ({
      ...p,
      own: true,
      match: Math.min(...[p.name, ...p.aliases].map((name) => quality(name, query))),
    })),
    ...CATALOG_ITEMS.filter((c) => !known.has(fold(c.name))).map((c) => ({
      ...c, uses: 0, own: false, match: quality(c.name, query),
    })),
  ];
  return candidates
    .filter((c) => c.match < 3 && fold(c.name) !== query)
    .sort(
      (a, b) =>
        a.match - b.match || Number(b.own) - Number(a.own) || b.uses - a.uses ||
        a.name.localeCompare(b.name, "de"),
    )
    .slice(0, limit)
    .map(({ name, topic }) => ({ name, topic }));
}
