import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { deviceRequestSchema } from "@/lib/items";
import { isListIntro, splitSpokenText } from "@/lib/spoken";
import { safeReturnTo } from "@/lib/return-to";
import { bestOffers, matches, type Offer } from "@/lib/offer-match";
import { offerLink } from "@/lib/offers";
import { type Product, suggest } from "@/lib/suggest";
import { guessTopic, namedTopic, topicOrder } from "@/lib/topics";

describe("gesprochenen Text zerlegen", () => {
  it.each([
    ["Milch und Spachtel", ["Milch", "Spachtel"]],
    ["milch, brot, und 2 gurken.", ["Milch", "Brot", "2 gurken"]],
    ["Hundefutter", ["Hundefutter"]],
    ["  , und ", []],
    ["Wasser ist alle", ["Wasser"]],
    ["das Wasser ist fast alle!", ["Wasser"]],
    ["Milch und Butter sind alle", ["Milch", "Butter"]],
    ["Wasser ist alle und Brot auch", ["Wasser", "Brot"]],
    ["wir haben kein Wasser mehr", ["Wasser"]],
    ["Wir haben kein Wasser und keine Milch mehr", ["Wasser", "Milch"]],
    ["Der Kaffee geht langsam zu Ende", ["Kaffee"]],
    ["Wir brauchen noch Salz und Mehl", ["Salz", "Mehl"]],
    ["Setz Milch und Brot auf die Einkaufsliste", ["Milch", "Brot"]],
    ["Pack Milch", ["Pack Milch"]],
    ["Alles-Kleber", ["Alles-Kleber"]],
    ["Alle", ["Alle"]],
    ["1,5 l Milch, Eier", ["1,5 l Milch", "Eier"]],
    ["mehrere sachen auf die liste:\nbananen\ntomaten\nSalz und Pfeffer", ["Bananen", "Tomaten", "Salz und Pfeffer"]],
    ["Mehrere Sachen auf die Liste: Bananen, Honig und Milch", ["Bananen", "Honig", "Milch"]],
    ["mehrere sachen auf die liste bananen tomaten marmelade", ["Bananen", "Tomaten", "Marmelade"]],
    ["Auf die Liste: passierte Tomaten", ["Passierte Tomaten"]],
    ["- Bananen\n- Eier\n3. Honig", ["Bananen", "Eier", "Honig"]],
    ["mehrere sachen auf die liste:", []],
  ])("%s", (spoken, expected) => expect(splitSpokenText(spoken)).toEqual(expected));
});

describe("Einleitung ohne Artikel", () => {
  it.each([
    ["mehrere sachen auf die liste:", true],
    ["Mehrere Sachen auf die Einkaufsliste", true],
    ["Folgende Sachen:", true],
    ["Milch auf die Liste", false],
    ["", false],
  ])("%s -> %s", (text, expected) => expect(isListIntro(text)).toBe(expected));
});

describe("Thema raten", () => {
  it.each([
    ["Fertigspachtel", "Baumarkt"],
    ["2 Liter Milch", "Supermarkt"],
    ["Bio-Gurke", "Supermarkt"],
    ["Blumenerde", "Baumarkt"],
    ["Tomatenpflanze", "Baumarkt"],
    ["klopapier", "Drogerien"],
    ["creme fraiche", "Supermarkt"],
    ["Oatly Barista", "Supermarkt"],
    ["WC-Reiniger", "Drogerien"],
    ["WC Reiniger Zitrone", "Drogerien"],
    ["Pfefferminztee", "Supermarkt"],
    ["500 g Möhren", "Supermarkt"],
    ["Rinderhack", "Supermarkt"],
    ["Schweinefilet", "Supermarkt"],
    ["Taschenlampe", "Baumarkt"],
    ["Rote Weine", "Getränkemarkt"],
    ["Zwiebelsuppe", "Supermarkt"],
    ["Johannisbeergelee", "Supermarkt"],
    ["Geschenkband", "Andere"],
    ["Preisschilder", "Andere"],
    ["Eisenwaren", "Andere"],
  ])("%s -> %s", (name, topic) => expect(guessTopic(name)).toBe(topic));

  it.each([
    ["Regal von IKEA", "Ikea"],
    ["Brot vom Lidl", "Aldi/Lidl"],
    ["Kuchen von Oma", undefined],
    ["Ikea-Regal", undefined],
  ])("genannter Laden: %s -> %s", (name, topic) =>
    expect(namedTopic(name, ["Markt", "Aldi/Lidl", "Ikea"])).toBe(topic));

  it("stellt Andere nach oben, dann die Reihenfolge des Haushalts, Unbekanntes dahinter", () => {
    expect(["Zoo", "Baumarkt", "Aal", "Andere", "Markt"].sort(topicOrder(["Markt", "Baumarkt", "Andere"]))).toEqual([
      "Andere", "Markt", "Baumarkt", "Aal", "Zoo",
    ]);
  });
});

describe("Vorschläge beim Tippen", () => {
  const own: Product[] = [
    { name: "Milch", topic: "Denns", aliases: ["leche"], uses: 15 },
    { name: "Milchreis", topic: "Supermarkt", aliases: [], uses: 1 },
  ];
  const names = (input: string) => suggest(input, own).map((s) => s.name);

  it("zeigt bei „See“ Fisch aus dem Katalog", () =>
    expect(names("See")).toEqual(["Seebarsch", "Seehecht", "Seelachs", "Seeteufel", "Seezunge"]));
  it("stellt eigene Artikel nach Häufigkeit voran, ohne Doppelte", () => {
    expect(names("mil").slice(0, 2)).toEqual(["Milch", "Milchreis"]);
    expect(suggest("mil", own)[0]!.topic).toBe("Denns");
    expect(names("mil").filter((n) => n === "Milch")).toHaveLength(1);
  });
  it("findet andere Schreibweisen", () => expect(names("lec")[0]).toBe("Milch"));
  it("ergänzt nur den letzten Teil", () => expect(names("Brot und seel")).toEqual(["Seelachs"]));
  it("schlägt nichts vor, wenn nichts oder alles getippt ist", () => {
    expect(names("")).toEqual([]);
    expect(names("Milch, ")).toEqual([]);
    expect(names("Seelachs")).toEqual([]);
  });
});

describe("Anfragen von Geräten", () => {
  it("zerlegt text, aber nicht items", () => {
    const body = deviceRequestSchema.parse({ text: "Milch und Brot", items: ["Salz und Pfeffer"] });
    expect(body.items.map((item) => item.name)).toEqual(["Salz und Pfeffer", "Milch", "Brot"]);
  });
  it.each([[{}], [{ text: " , " }], [{ items: [] }], [null], [{ items: ["x".repeat(201)] }],
    [{ items: [{ name: "Milch", link: "javascript:alert(1)" }] }]])("lehnt %j ab", (body) =>
    expect(deviceRequestSchema.safeParse(body).success).toBe(false));
});

describe("Rücksprung nach der Anmeldung", () => {
  it("behält Ziele in der App", () =>
    expect(safeReturnTo("/oauth/consent?authorization_id=1")).toBe("/oauth/consent?authorization_id=1"));
  it.each(["https://boese.example", "//boese.example", "/\\boese.example", "/\t/boese.example", undefined])(
    "verwirft %s", (value) => expect(safeReturnTo(value)).toBe("/"));
});

describe("Links zu Angeboten", () => {
  const query = (name: string) => new URL(offerLink(name)).searchParams.get("query");
  it.each([
    ["Butter 3x", "Butter"],
    ["2 Liter Milch", "Milch"],
    ["500g Mehl", "Mehl"],
    ["Brot (das da)", "Brot"],
    ["Hafermilch", "Haferdrink"],
    ["2 Bio Hafermilch", "Bio Haferdrink"],
    ["Oatly", "Oatly"],
    ["Alpro", "Alpro"],
    ["Möhren", "Karotten"],
    ["Spüli", "Spülmittel"],
    ["Coca-Cola & Fanta", "Coca-Cola & Fanta"],
    ["7up", "7up"],
  ])("%s -> %s", (name, expected) => expect(query(name)).toBe(expected));
});

describe("Angebote zu Artikeln", () => {
  it.each([
    ["Butter", "Butter Genuss 250 g", null, true],
    ["Butter", "Baguette 160 g, Kräuterbutter", null, false],
    ["Butter", "Butterkeks 200 g", null, false],
    ["Milch", "Frische H-Milch 1 l", null, true],
    ["Milch", "Milch-Schnitte 5er", null, false],
    ["Tomate", "Tomaten 400 g, Stückig", "ORO DI PARMA", false],
    ["Tomate", "Rispentomaten 500 g", null, false],
    ["Tomate", "Tomaten 500 g", null, true],
    ["Brot", "Russisch Brot 125 g", "BISCOTTO", false],
    ["Russisch Brot", "Russisch Brot 125 g", "BISCOTTO", true],
    ["Brötchen", "Mini-Brötchen 250 g, Röstzwiebel", "LE GUSTO", false],
    ["Kaffee", "Kaffee Sticks, 3 in 1 Milka", "JACOBS", false],
    ["Kaffee", "Kaffee 500 g", "JACOBS", true],
    ["Olivenöl", "Olivenöl Spray 200 ml", "BERTOLLI", false],
    ["Olivenöl", "Originale Olivenöl Extra 0,75 l", "BERTOLLI", true],
    ["Katzenfutter", "Katzennassfutter 3,4 kg", "SHEBA", true],
    ["Passierte Tomaten", "Tomaten 400 g, Passiert Natur", "ORO DI PARMA", true],
    ["Oatly", "Barista Edition 1 l", "Oatly", true],
    ["Haferdrink", "Bio Haferdrink 1 l", "Alnatura", true],
    ["Himbeeren", "High Protein Skyr 150 g, Himbeere", "EHRMANN", false],
  ])("%s / %s", (term, name, brand, expected) => expect(matches(term, { name, brand })).toBe(expected));

  it("nimmt je Kette das günstigste, das heute gilt", () => {
    const offer = (chain: string, price: number, from = "2026-12-28", until = "2027-01-02"): Offer => ({
      name: "Haferdrink 1 l", brand: null, price, unitPrice: null, unit: null, bundle: null, chain, from, until, url: null,
    });
    const found = bestOffers("2 Hafermilch", [
      offer("Denns", 1.99), offer("Denns", 1.49), offer("Penny", 0.95),
      offer("Aldi Süd", 0.5, "2027-01-08", "2027-01-09"), offer("Aldi Nord", 0.4, "2026-12-20", "2026-12-26"),
    ], "2026-12-31");
    expect(found.map((o) => [o.chain, o.price])).toEqual([["Penny", 0.95], ["Denns", 1.49]]);
  });

  it("vergleicht nach Grundpreis und nimmt bei Gleichstand den schlichteren Namen", () => {
    const offer = (name: string, price: number, unitPrice: number | null): Offer => ({
      name, brand: null, price, unitPrice, unit: "kg", bundle: null, chain: "Penny", from: null, until: null, url: null,
    });
    const best = (...offers: Offer[]) => bestOffers("Mehl", offers, "2026-12-31")[0]!.name;
    expect(best(offer("Mehl 100 g", 0.5, 5), offer("Mehl 1 kg", 1, 1))).toBe("Mehl 1 kg");
    expect(best(offer("Mehl 100 g", 0.5, null), offer("Mehl 1 kg", 1, 1))).toBe("Mehl 100 g");
    expect(best(offer("Mehl 1 kg, Dinkel", 1, 1), offer("Mehl 1 kg", 1, 1))).toBe("Mehl 1 kg");
  });
});

it("hat den aktuellen Skill im ZIP, sonst npm run skill ausführen", () => {
  const packed = execFileSync("unzip", ["-p", "public/einkaufsliste-skill.zip", "einkaufsliste/SKILL.md"], { encoding: "utf8" });
  expect(packed).toBe(readFileSync("skill/einkaufsliste/SKILL.md", "utf8"));
});
