import { fold } from "./topics";

// Angebotsseiten bei meinprospekt.de, die es dort wirklich gibt. Für andere
// Stichwörter antwortet die Seite mit einem Fehler, deshalb diese feste Liste.
const KEYWORDS = new Set(
  `butter kaese karotten passierte-tomaten saft`.split(/\s+/),
);

// Hier gebräuchliche Namen, die dort anders heißen.
const SYNONYMS: Record<string, string> = {
  moehren: "karotten",
  mohrrueben: "karotten",
  klopapier: "toilettenpapier",
  spueli: "spuelmittel",
  geschirrspueltabs: "spuelmaschinentabs",
  porree: "lauch",
  haehnchenbrustfilet: "haehnchenbrust",
  trauben: "weintrauben",
  gluehlampen: "gluehbirnen",
  rinderhack: "hackfleisch",
};

function slug(text: string): string {
  const umlauts = text
    .toLocaleLowerCase("de")
    .replace(/[äöü]/g, (letter) => ({ ä: "ae", ö: "oe", ü: "ue" })[letter]!);
  return fold(umlauts).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function keyword(word: string): string | undefined {
  // Einzahl und Mehrzahl: „Gurke“ und „Gurken“, „Zitronen“ und „Zitrone“.
  const forms = [word, `${word}n`, `${word}en`, word.replace(/n$/, ""), word.replace(/en$/, "")];
  return forms.map((form) => SYNONYMS[form] ?? form).find((form) => KEYWORDS.has(form));
}

/** Link zu den Angeboten bei MeinProspekt, sofern es für den Artikel eine Seite gibt. */
export function offerLink(name: string): string | undefined {
  const whole = slug(name);
  // Von hinten, weil dort meist die Ware steht: „Bio Vollkorn Mehl“.
  const found = keyword(whole) ?? whole.split("-").reverse().map(keyword).find(Boolean);
  return found && `https://www.meinprospekt.de/angebote/${found}`;
}
