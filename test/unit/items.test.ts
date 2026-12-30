import { describe, expect, it } from "vitest";
import { deviceRequestSchema, splitSpokenText } from "@/lib/items";
import { safeReturnTo } from "@/lib/return-to";
import { offerLink } from "@/lib/offers";
import { type Product, suggest } from "@/lib/suggest";
import { guessTopic, topicOrder } from "@/lib/topics";

describe("gesprochenen Text zerlegen", () => {
  it.each([
    ["Milch und Spachtel", ["Milch", "Spachtel"]],
    ["milch, brot, und 2 gurken.", ["Milch", "Brot", "2 gurken"]],
    ["Hundefutter", ["Hundefutter"]],
    ["  , und ", []],
  ])("%s", (spoken, expected) => expect(splitSpokenText(spoken)).toEqual(expected));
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
    ["Geschenkband", "Andere"],
    ["Preisschilder", "Andere"],
    ["Eisenwaren", "Andere"],
  ])("%s -> %s", (name, topic) => expect(guessTopic(name)).toBe(topic));

  it("hält die Reihenfolge des Haushalts ein, Unbekanntes dahinter", () => {
    expect(["Zoo", "Baumarkt", "Aal", "Markt"].sort(topicOrder(["Markt", "Baumarkt"]))).toEqual([
      "Markt", "Baumarkt", "Aal", "Zoo",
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
  it.each([
    ["Butter 3x", "butter"],
    ["2 Liter Milch", "milch"],
    ["Möhren", "karotten"],
    ["Klopapier", "toilettenpapier"],
    ["Bio-Gurke", "gurken"],
    ["Käse", "kaese"],
    ["Hafermilch", "oatly"],
    ["2 Haferdrinks", "oatly"],
    ["Oatly Barista", "oatly"],
    ["Alpro Mandel", "alpro"],
    ["Passierte Tomaten", "passierte-tomaten"],
  ])("%s -> %s", (name, word) =>
    expect(offerLink(name)).toBe(`https://www.meinprospekt.de/angebote/${word}`));
  it.each(["Butternusskürbis", "Auto waschen", "Marmor Reparatur"])("%s bleibt ohne Link", (name) =>
    expect(offerLink(name)).toBeUndefined());
});
