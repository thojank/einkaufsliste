// Reihenfolge = Reihenfolge auf der Seite. Neue Themen einfach ergänzen.
export const TOPICS = ["Supermarkt", "Drogerie", "Baumarkt", "Garten", "Sonstiges"] as const;
export const FALLBACK_TOPIC = "Sonstiges";

// Nur für Artikel, die noch nie auf der Liste standen. Danach merkt sich die
// Datenbank das zuletzt gewählte Thema.
const KEYWORDS: Record<string, string[]> = {
  Drogerie: [
    "zahnpasta", "zahnbürste", "shampoo", "duschgel", "seife", "deo", "creme", "windeln",
    "klopapier", "toilettenpapier", "taschentücher", "küchenrolle", "waschmittel", "spülmittel",
    "putzmittel", "müllbeutel", "rasier", "pflaster", "watte", "entkalker", "weichspüler",
  ],
  Baumarkt: [
    "spachtel", "schraube", "dübel", "nägel", "bohrer", "silikon", "acryl", "farbe", "pinsel",
    "farbrolle", "malerkrepp", "abdeckfolie", "schleifpapier", "gips", "mörtel", "zement",
    "fliese", "fugen", "kleber", "holz", "leiste", "kabel", "steckdose", "glühbirne", "lampe",
    "scharnier", "werkzeug", "batterie",
  ],
  Garten: [
    "blumenerde", "dünger", "samen", "saatgut", "rasen", "rindenmulch", "blumentopf", "pflanze",
    "gießkanne", "gartenschlauch", "hecke", "kompost",
  ],
  Supermarkt: [
    "milch", "butter", "brot", "brötchen", "käse", "joghurt", "quark", "sahne", "eier", "mehl",
    "zucker", "salz", "pfeffer", "nudeln", "reis", "kaffee", "tee", "wasser", "saft", "bier",
    "wein", "wurst", "schinken", "fleisch", "hähnchen", "hack", "fisch", "obst", "gemüse",
    "äpfel", "apfel", "banane", "tomate", "gurke", "kartoffel", "zwiebel", "knoblauch", "salat",
    "paprika", "möhre", "zitrone", "öl", "essig", "senf", "ketchup", "marmelade", "honig",
    "müsli", "haferflocken", "schokolade", "chips", "pizza", "nüsse", "backpulver", "hefe",
  ],
};

/** Rät das Thema aus dem Namen. Kurze Stichwörter zählen nur als ganzes Wort. */
export function guessTopic(name: string): string {
  const text = name.toLocaleLowerCase("de");
  const words = text.split(/[^\p{L}]+/u);
  let best = { topic: FALLBACK_TOPIC, length: 0 };
  for (const [topic, keywords] of Object.entries(KEYWORDS)) {
    for (const keyword of keywords) {
      const hit = keyword.length <= 4 ? words.includes(keyword) : text.includes(keyword);
      // Das längste Stichwort gewinnt: „Blumenerde“ vor „Erde“, „Schokolade“ vor „Lade“.
      if (hit && keyword.length > best.length) best = { topic, length: keyword.length };
    }
  }
  return best.topic;
}

/** Bekannte Themen in fester Reihenfolge, eigene alphabetisch dahinter. */
export function compareTopics(a: string, b: string): number {
  const rank = (topic: string) => {
    const index = (TOPICS as readonly string[]).indexOf(topic);
    return index === -1 ? TOPICS.length : index;
  };
  return rank(a) - rank(b) || a.localeCompare(b, "de");
}
