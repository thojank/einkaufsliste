import { describe, expect, it } from "vitest";
import { deviceRequestSchema, splitSpokenText } from "@/lib/items";
import { safeReturnTo } from "@/lib/return-to";
import { compareTopics, guessTopic } from "@/lib/topics";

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
    ["Blumenerde", "Garten"],
    ["Klopapier", "Drogerie"],
    ["Geschenkband", "Sonstiges"],
    // „tee“ steckt in Steckdose nicht, „reis“ aber in Preisschild: kurze Wörter nur ganz.
    ["Preisschilder", "Sonstiges"],
  ])("%s -> %s", (name, topic) => expect(guessTopic(name)).toBe(topic));

  it("sortiert eigene Themen hinter die festen", () => {
    expect(["Zoo", "Baumarkt", "Apotheke", "Supermarkt"].sort(compareTopics)).toEqual([
      "Supermarkt", "Baumarkt", "Apotheke", "Zoo",
    ]);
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
