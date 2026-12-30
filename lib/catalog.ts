// Allgemeiner Katalog für Vorschläge beim Tippen. Eigene Artikel aus der
// Datenbank gehen immer vor. Neue Artikel einfach in die passende Zeile schreiben.
const CATALOG: Record<string, string> = {
  Supermarkt: `
    Agavendicksaft, Ahornsirup, Ananas, Äpfel, Apfelmus, Aprikosen, Artischocken, Auberginen,
    Aufschnitt, Avocado, Backpulver, Bacon, Baguette, Balsamico, Bananen, Bärlauch, Basilikum,
    Birnen, Blätterteig, Blaubeeren, Blumenkohl, Bohnen, Bonbons, Bratwurst, Brezeln, Brokkoli,
    Brombeeren, Brot, Brötchen, Brühe, Bulgur, Burgerbrötchen, Butter, Buttermilch, Camembert,
    Champignons, Cheddar, Chicorée, Chili, Chinakohl, Chips, Ciabatta, Cocktailtomaten,
    Cornflakes, Couscous, Cracker, Croissants, Crème fraîche, Currypaste, Currypulver, Datteln,
    Dill, Dosentomaten, Eier, Eis, Eisbergsalat, Eiswürfel, Emmentaler, Erbsen, Erdbeeren,
    Erdnussbutter, Erdnüsse, Espresso, Essig, Essiggurken, Feigen, Feldsalat, Fenchel, Feta,
    Fischstäbchen, Fladenbrot, Fleischwurst, Forelle, Frischkäse, Frühlingszwiebeln, Garnelen,
    Gelatine, Gelierzucker, Gnocchi, Gorgonzola, Gouda, Granatapfel, Grapefruit, Grieß,
    Grillkäse, Grünkohl, Gummibärchen, Gurken, Hackfleisch, Haferflocken, Alpro, Haferdrink, Hafermilch, Oatly,
    Hähnchenbrust, Hähnchenschenkel, Halloumi, Hefe, Heilbutt, Hering, Himbeeren, Honig, Hummus,
    Ingwer, Joghurt, Johannisbeeren, Kabeljau, Kaffee, Kakao, Kapern, Karotten, Kartoffeln,
    Käse, Kassler, Kefir, Kekse, Ketchup, Kichererbsen, Kidneybohnen, Kirschen, Kiwi,
    Knäckebrot, Knoblauch, Kohlrabi, Kokosmilch, Koriander, Kroketten, Kuchen, Kürbis, Lachs,
    Lakritz, Lammfleisch, Lasagneplatten, Lauch, Laugenstangen, Leberwurst, Limetten, Linsen,
    Mais, Makrele, Mandarinen, Mandeln, Mango, Mangold, Margarine, Marmelade, Mascarpone,
    Matjes, Mayonnaise, Mehl, Melone, Mettwurst, Milch, Minze, Mozzarella, Muscheln, Müsli,
    Naan, Nektarinen, Nudeln, Nüsse, Nutella, Oliven, Olivenöl, Orangen, Oregano, Pak Choi,
    Paniermehl, Papaya, Paprika, Paprikapulver, Parmesan, Passierte Tomaten, Pastinaken, Pesto,
    Petersilie, Pfeffer, Pfifferlinge, Pfirsiche, Pflaumen, Physalis, Pita, Pizza, Pizzateig,
    Polenta, Pommes, Popcorn, Pralinen, Pudding, Puderzucker, Putenbrust, Quark, Quinoa,
    Raclettekäse, Radicchio, Radieschen, Rahmspinat, Räucherlachs, Reibekäse, Reis, Reiswaffeln,
    Rettich, Rhabarber, Ricotta, Rinderfilet, Romanasalat, Rosenkohl, Rosinen, Rosmarin, Rosé,
    Rotbarsch, Rote Bete, Rotkohl, Rotwein, Rucola, Sahne, Salami, Salat, Salz, Salzstangen,
    Sandwichbrot, Sardellen, Saure Sahne, Schalotten, Schinken, Schinkenwürfel, Schmand,
    Schnittlauch, Schnitzel, Schokolade, Scholle, Seebarsch, Seehecht, Seelachs, Seeteufel,
    Seezunge, Sekt, Sellerie, Senf, Skyr, Sojamilch, Sojasauce, Sonnenblumenkerne,
    Sonnenblumenöl, Spaghetti, Spargel, Speck, Speisestärke, Spinat, Spitzkohl, Steak,
    Steckrüben, Suppenfleisch, Suppenhuhn, Süßkartoffeln, Tahini, Tee, Thunfisch,
    Thunfischsteak, Thymian, Tiefkühlbeeren, Tiefkühlerbsen, Tiefkühlgemüse, Tiefkühlkräuter,
    Tintenfisch, Toastbrot, Tofu, Tomaten, Tomatenmark, Tortillas, Trauben, Vanillezucker,
    Vollkornbrot, Walnüsse, Weißkohl, Weißwein, Wiener Würstchen, Wirsing, Wraps, Wurst, Zander,
    Zimt, Zitronen, Zucchini, Zucker, Zuckerschoten, Zwieback, Zwiebeln`,
  Drogerien: `
    Abschminkpads, Alufolie, Backpapier, Badreiniger, Batterien, Binden, Bodylotion,
    Conditioner, Deo, Duschgel, Entkalker, Feuchttücher, Frischhaltefolie, Gefrierbeutel,
    Geschirrspültabs, Glasreiniger, Haargel, Haarspray, Handcreme, Handseife, Kaffeefilter,
    Kerzen, Klarspüler, Klopapier, Kondome, Küchenrolle, Lippenpflege, Müllbeutel, Mundspülung,
    Nagellackentferner, Pflaster, Putzlappen, Rasierklingen, Rasierschaum, Regeneriersalz,
    Schwämme, Seife, Servietten, Shampoo, Sonnencreme, Spülmittel, Staubsaugerbeutel,
    Streichhölzer, Tampons, Taschentücher, Waschmittel, Wattestäbchen, WC-Reiniger, Weichspüler,
    Windeln, Zahnbürsten, Zahnpasta, Zahnseide`,
  Apotheke: `
    Desinfektionsmittel, Fieberthermometer, Halstabletten, Hustensaft, Ibuprofen, Magnesium,
    Nasenspray, Paracetamol, Verbandszeug, Vitamin D, Wundsalbe`,
  Baumarkt: `
    Abdeckfolie, Acryl, Blumenerde, Blumentopf, Blumenzwiebeln, Bohrer, Dübel, Dünger,
    Epoxidharz, Farbe, Farbrolle, Fertigspachtel, Fliesenkleber, Fugenmörtel, Gartenhandschuhe,
    Gartenschlauch, Gießkanne, Gips, Glühbirnen, Holzleim, Kabelbinder, Klarlack, Malerkrepp,
    Nägel, Pflanzen, Pinsel, Rasensamen, Rindenmulch, Saatgut, Schleifpapier, Schrauben,
    Sekundenkleber, Silikon, Spachtelmasse, Steckdose, Tomatenpflanzen, Verlängerungskabel`,
  Tierladen: `
    Hundefutter, Hundeleckerli, Katzenfutter, Katzenstreu, Kotbeutel, Vogelfutter`,
  Getränkemarkt: `
    Apfelsaft, Bier, Cola, Limonade, Mineralwasser, Orangensaft, Saft, Tonic Water, Traubensaft,
    Wasser`,
};

export type Suggestion = { name: string; topic: string };

export const CATALOG_TOPICS = Object.keys(CATALOG);
export const CATALOG_ITEMS: Suggestion[] = Object.entries(CATALOG).flatMap(([topic, names]) =>
  names.split(",").map((name) => ({ name: name.trim(), topic })),
);
