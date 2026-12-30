import { fold } from "./topics";

// Angebotsseiten bei meinprospekt.de, die es dort wirklich gibt. Für andere
// Stichwörter antwortet die Seite mit einem Fehler, deshalb diese feste Liste.
const KEYWORDS = new Set(
  `alpro aepfel broccoli toast ananas apfelsaft auberginen aufschnitt avocado backpapier baguette bananen
    basmatireis batterien bier birnen blumenerde blumenkohl bohnen broetchen brot butter
    champignons chips cola couscous creme-fraiche duschgel eier eis eisbergsalat erbsen
    erdbeeren espresso essig farbe feta fisch fischstaebchen fladenbrot frischkaese garnelen
    gnocchi gouda grillkohle gurken hackfleisch haehnchen haehnchenbrust haferflocken
    himbeeren hundefutter ingwer joghurt kaese kaffee kaffeekapseln karotten kartoffeln
    katzenfutter katzenstreu kekse kerzen ketchup kirschen kiwi kloesse knaeckebrot knoblauch
    knollensellerie kochschinken kohlrabi kuechenrolle kuerbis lachs lauch linsen mais
    mandarinen margarine marmelade mayonnaise mehl melone milch mineralwasser mozzarella muesli
    nudeln nutella oatly olivenoel orangen paprika parmesan passierte-tomaten pesto pflaumen pizza
    porree pudding putenbrust quark raclettekaese reis ricotta rinderfilet rotkohl rucola saft
    sahne salami salat schinken schmand schokolade schrauben seelachs sekt senf shampoo silikon
    skyr sojamilch spaghetti spargel speck spinat spuelmaschinentabs staudensellerie
    taschentuecher tee thunfisch tiefkuehlpizza tofu toilettenpapier tomaten tomatenmark
    waschmittel wasser wein weintrauben windeln wraps zahnpasta zitronen zucchini zucker
    zwiebeln`.split(/\s+/),
);

// Hier gebräuchliche Namen, die dort anders heißen.
const SYNONYMS: Record<string, string> = {
  // Haferdrinks aller Marken stehen dort unter Oatly, die Seite „hafermilch“ ist leer.
  hafermilch: "oatly",
  haferdrink: "oatly",
  moehren: "karotten",
  mohrrueben: "karotten",
  klopapier: "toilettenpapier",
  geschirrspueltabs: "spuelmaschinentabs",
  haehnchenbrustfilet: "haehnchenbrust",
  trauben: "weintrauben",
  rinderhack: "hackfleisch",
  orangensaft: "saft",
  emmentaler: "kaese",
  camembert: "kaese",
  toastbrot: "toast",
  brokkoli: "broccoli",
  vollkornbrot: "brot",
  apfel: "aepfel",
  ei: "eier",
};

function slug(text: string): string {
  const umlauts = text
    .toLocaleLowerCase("de")
    .replace(/[äöü]/g, (letter) => ({ ä: "ae", ö: "oe", ü: "ue" })[letter]!);
  return fold(umlauts).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function keyword(word: string): string | undefined {
  // Einzahl und Mehrzahl: „Gurke“ und „Gurken“, „Zitronen“ und „Zitrone“.
  const forms = [word, `${word}n`, `${word}en`, word.replace(/s$/, ""), word.replace(/n$/, ""), word.replace(/en$/, "")];
  return forms.map((form) => SYNONYMS[form] ?? form).find((form) => KEYWORDS.has(form));
}

/** Link zu den Angeboten bei MeinProspekt, sofern es für den Artikel eine Seite gibt. */
export function offerLink(name: string): string | undefined {
  const whole = slug(name);
  // Von hinten, weil dort meist die Ware steht: „Bio Vollkorn Mehl“.
  const found = keyword(whole) ?? whole.split("-").reverse().map(keyword).find(Boolean);
  return found && `https://www.meinprospekt.de/angebote/${found}`;
}
