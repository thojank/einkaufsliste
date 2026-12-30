import "server-only";
import { unstable_cache } from "next/cache";
import { z } from "zod";
import { bestOffers, type Offer } from "./offer-match";

const CHAINS = {
  aldi_sued: "Aldi Süd",
  aldi_nord: "Aldi Nord",
  denns: "Denns",
  penny: "Penny",
  netto_de: "Netto (Hund)",
};
type Chain = keyof typeof CHAINS;

const PAGE_SIZE = 100;
const MAX_PAGES = 20;
const HOUR = 60 * 60;

const pageSchema = z.object({
  total: z.number(),
  products: z.array(
    z.object({
      name: z.string(),
      brand: z.string().nullish(),
      price: z.number(),
      unit_price: z.number().nullish(),
      unit: z.string().nullish(),
      multi_buy_quantity: z.number().nullish(),
      multi_buy_price: z.number().nullish(),
      valid_from: z.string().nullish(),
      valid_until: z.string().nullish(),
      product_url: z.string().nullish(),
    }),
  ),
});

async function fetchPage(chain: Chain, page: number) {
  const base = process.env.PRIJSPROFEET_API_URL ?? "https://www.prijsprofeet.de/api/v1";
  const key = process.env.PRIJSPROFEET_API_KEY;
  const response = await fetch(
    `${base}/products/retailer/${chain}?page=${page}&page_size=${PAGE_SIZE}`,
    {
      headers: { "User-Agent": "Einkaufsliste/1.0", ...(key && { "X-API-Key": key }) },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error(`PrijsProfeet ${chain}: ${response.status}`);
  return pageSchema.parse(await response.json());
}

const loadChain = unstable_cache(
  async (chain: Chain) => {
    const first = await fetchPage(chain, 1);
    const pages = Math.min(Math.ceil(first.total / PAGE_SIZE), MAX_PAGES);
    const rest = await Promise.all(
      Array.from({ length: Math.max(pages - 1, 0) }, (_, i) => fetchPage(chain, i + 2)),
    );
    const offers = [first, ...rest].flatMap((page) => page.products).map(
      (p): Offer => ({
        name: p.name,
        brand: p.brand ?? null,
        price: p.price,
        unitPrice: p.unit_price ?? null,
        unit: p.unit ?? null,
        bundle:
          p.multi_buy_quantity && p.multi_buy_quantity > 1 && p.multi_buy_price
            ? { quantity: p.multi_buy_quantity, price: p.multi_buy_price }
            : null,
        chain: CHAINS[chain],
        from: p.valid_from?.slice(0, 10) ?? null,
        until: p.valid_until?.slice(0, 10) ?? null,
        url: p.product_url?.startsWith("https://") ? p.product_url : null,
      }),
    );
    return { fetchedAt: Date.now(), offers };
  },
  ["prijsprofeet-v2"],
  { revalidate: 6 * HOUR },
);

// Nach einem Fehler zehn Minuten Pause, denn die Liste lädt sich alle 20 Sekunden neu.
const pausedUntil = new Map<Chain, number>();

async function chainOffers(chain: Chain): Promise<Offer[]> {
  if ((pausedUntil.get(chain) ?? 0) > Date.now()) return [];
  try {
    const { fetchedAt, offers } = await loadChain(chain);
    // Laut Bedingungen dürfen Preise höchstens 24 Stunden alt sein.
    return Date.now() - fetchedAt < 24 * HOUR * 1000 ? offers : [];
  } catch (error) {
    console.error(error);
    pausedUntil.set(chain, Date.now() + 10 * 60 * 1000);
    return [];
  }
}

/** Laufende Angebote je Eintrag. Ein Ausfall blendet nur die Angebote aus, nie die Liste. */
export async function findOffers(items: { id: string; name: string }[]): Promise<Record<string, Offer[]>> {
  if (items.length === 0) return {};
  // Ohne Schlüssel antwortet nur Aldi Süd.
  const chains = (Object.keys(CHAINS) as Chain[]).filter(
    (chain) => chain === "aldi_sued" || process.env.PRIJSPROFEET_API_KEY,
  );
  const offers = (await Promise.all(chains.map(chainOffers))).flat();
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  return Object.fromEntries(items.map(({ id, name }) => [id, bestOffers(name, offers, today)]));
}
