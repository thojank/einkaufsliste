import { FALLBACK_TOPIC, guessTopic } from "./topics";

// Versteht gesprochene und getippte Sätze rund um die Liste:
// „Wasser ist alle“, „Setz Milch und Brot auf die Liste“, „Mehrere Sachen auf die Liste: …“

const LIST = "(?:auf|in|für|zu)\\s+(?:(?:die|der|unsere|unserer|meine|meiner)\\s+)?(?:einkaufs|einkauf)?liste";
const VERB = "(?:setze?|schreibe?|packe?|tue?|nimm|füge?)";
const THINGS = "(?:mehrere|folgende|diese|ein\\s+paar|viele|neue)\\s+(?:sachen|dinge|artikel|einträge)";

/** Einleitung ohne eigenen Artikel, dahinter folgt die Aufzählung. */
const INTRO = new RegExp(
  `^\\s*(?:bitte\\s+)?(?:(?:${VERB}\\s+)?(?:${THINGS}\\s+)?${LIST}(?:\\s+(?:setzen|schreiben|packen|hinzu|hinzufügen))?(?=\\s*(?::|\\n|$)|\\s+\\S)|${THINGS}(?=\\s*(?::|\\n|$)))\\s*[:.,–-]*\\s*`,
  "iu",
);
const ON_LIST = new RegExp(`\\s+${LIST}(?:\\s+(?:setzen|schreiben|packen|hinzu|hinzufügen))?$`, "iu");
const PUT = new RegExp(`^(?:bitte\\s+)?${VERB}\\s+(?:(?:bitte|mir|uns|noch|auch|mal)\\s+)*`, "iu");

const OFTEN = "(?:(?:auch|schon|fast|bald|jetzt|leider|gerade|langsam|wieder|so\\s+gut\\s+wie)\\s+)*";
const LEADS = [
  /^(?:bitte\s+)?(?:ich|wir)\s+(?:brauchen?|benötigen?)\s+/iu,
  /^(?:ich|wir)\s+haben?\s+(?=(?:fast\s+)?kein)/iu,
  /^(?:es\s+)?fehl(?:t|en)\s+(?:uns\s+)?/iu,
  /^(?:bitte\s+)?(?:kaufe?|besorge?)\s+/iu,
  /^(?:fast\s+)?kein(?:e|en|er)?\s+(?=\S)/iu,
];
const TAILS = [
  new RegExp(`\\s+(?:ist|sind|wird|werden)\\s+${OFTEN}(?:alle|leer|aus|aufgebraucht|knapp|zu\\s+ende|weg)$`, "iu"),
  new RegExp(`\\s+(?:geht|gehen)\\s+${OFTEN}(?:uns\\s+)?${OFTEN}(?:zu\\s+ende|aus|zur\\s+neige)$`, "iu"),
  /\s+haben\s+wir\s+(?:nicht|keine?[ns]?)\s+mehr$/iu,
  /\s+fehl(?:t|en)(?:\s+(?:uns|noch|auch))*$/iu,
  /\s+alle$/iu,
  /\s+mehr(?:\s+(?:da|im\s+haus|zu\s*hause))?$/iu,
];
const FILLER = /^(?:das|der|die|den|unser(?:e|en)?|noch|auch|wieder|dringend)\s+(?=\S)/iu;

/** Wahr, wenn nur die Einleitung da ist und die Artikel erst noch kommen. */
export function isListIntro(text: string): boolean {
  return text.trim() !== "" && text.replace(INTRO, "").trim() === "";
}

/** Macht aus „Milch, Brot und 2 Gurken“ drei Artikel. */
export function splitSpokenText(spoken: string): string[] {
  const text = spoken.replace(INTRO, "");
  const listed = text !== spoken;
  const onList = ON_LIST.test(text.replace(/[.!?\s]+$/u, ""));
  // In einer Liste mit Zeilen ist „Salz und Pfeffer“ ein Artikel. „1,5 l“ bleibt immer zusammen.
  const lines = /\S\s*\n\s*\S/u.test(text);
  let sentence = onList;

  const strip = (part: string, pattern: RegExp) => {
    const rest = part.replace(pattern, "");
    if (rest === part || !rest.trim()) return part;
    sentence = true;
    return rest.trim();
  };

  let parts = text
    .split(lines ? /\s*(?:(?<!\d),|,(?!\d)|[;\n])\s*/u : /\s*(?:(?<!\d),|,(?!\d)|[;\n])\s*|\s+und\s+/iu)
    .map((part) =>
      part
        .replace(/^(?:[-–•*☐✓]|\[[ x]?\]|\d+[.)](?=\s))\s*/iu, "")
        .replace(/^und\s+/iu, "")
        .replace(/[.!?\s]+$/u, "")
        .trim(),
    )
    .filter(Boolean)
    .map((part) => {
      let rest = onList ? strip(strip(part, ON_LIST), PUT) : part;
      for (const pattern of [...TAILS, ...LEADS]) rest = strip(rest, pattern);
      return rest;
    });

  if (sentence) {
    parts = parts.map((part) => {
      let rest = part.replace(/(?<=\S)\s+auch$/iu, "");
      while (FILLER.test(rest)) rest = rest.replace(FILLER, "");
      return rest;
    });
  }

  // Diktiert ohne Pausen: „auf die Liste Bananen Tomaten Honig“, wenn jedes Wort ein bekannter Artikel ist.
  const words = parts[0]?.split(/\s+/u) ?? [];
  if (listed && parts.length === 1 && words.length > 1 && words.every((word) => guessTopic(word) !== FALLBACK_TOPIC)) {
    parts = words;
  }

  return parts.map((part) => part.charAt(0).toLocaleUpperCase("de") + part.slice(1));
}
