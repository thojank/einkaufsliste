// Allgemeiner Katalog für Vorschläge beim Tippen. Eigene Artikel aus der
// Datenbank gehen immer vor. Neue Artikel einfach in die passende Zeile schreiben.
const CATALOG: Record<string, string> = {
  Supermarkt: `
    Agavendicksaft, Ahornsirup, Alpro, Ananas, Äpfel, Apfelmus, Apfelsaft, Aprikosen,
    Artischocken, Auberginen, Aufschnitt, Avocado, Backpulver, Bacon, Baguette, Baiser, Balsamico,
    Bananen, Bärlauch, Basilikum, Birnen, Blätterteig, Blaubeeren, Blumenkohl, Bohnen, Bonbons,
    Bratwurst, Brezeln, Brokkoli, Brombeeren, Brot, Brötchen, Brühe, Brühwürfel, Bulgur,
    Burgerbrötchen, Butter, Buttermilch, Camembert, Cannelloni, Champignons, Cheddar, Chicorée,
    Chili, Chinakohl, Chips, Ciabatta, Cocktailtomaten, Cornflakes, Cornichons, Couscous, Cracker,
    Crème fraîche, Croissants, Currypaste, Currypulver, Datteln, Dill, Dosentomaten, Eier, Eis,
    Eisbergsalat, Eiswürfel, Emmentaler, Erbsen, Erdbeeren, Erdnussbutter, Erdnüsse, Espresso,
    Essig, Essiggurken, Feigen, Feldsalat, Fenchel, Feta, Filet, Fisch, Fischstäbchen, Fladenbrot,
    Fleisch, Fleischwurst, Forelle, Frischkäse, Frühlingszwiebeln, Garnelen, Gelatine,
    Gelierzucker, Gemüse, Gewürze, Gnocchi, Gorgonzola, Gouda, Granatapfel, Grapefruit, Grieß,
    Grillkäse, Grünkohl, Gulasch, Gummibärchen, Gurken, Hack, Hackfleisch, Haferdrink,
    Haferflocken, Hafermilch, Hähnchen, Hähnchenbrust, Hähnchenschenkel, Halloumi, Hefe,
    Heidelbeeren, Heilbutt, Hering, Himbeeren, Honig, Hühnchen, Hummus, Ingwer, Joghurt,
    Johannisbeeren, Kabeljau, Kaffee, Kaffeekapseln, Kaffeepads, Kakao, Kapern, Karotten,
    Kartoffeln, Käse, Käsekuchen, Kassler, Kaugummi, Kefir, Kekse, Ketchup, Kichererbsen,
    Kidneybohnen, Kirschen, Kiwi, Klöße, Knäckebrot, Knoblauch, Knödel, Kohl, Kohlrabi,
    Kokosmilch, Koriander, Kräuter, Kräuterbutter, Kroketten, Kuchen, Kürbis, Lachs, Lakritz,
    Lammfleisch, Lasagneplatten, Lauch, Laugenstangen, Leberwurst, Limetten, Linsen, Mais,
    Makrele, Mandarinen, Mandeln, Mango, Mangold, Margarine, Marmelade, Mascarpone, Matjes,
    Maultaschen, Mayonnaise, Mehl, Melone, Mettwurst, Milch, Minze, Möhren, Mozzarella, Muscheln,
    Müsli, Naan, Nektarinen, Nudeln, Nüsse, Nutella, Oatly, Obst, Öl, Oliven, Olivenöl, Orangen,
    Orangensaft, Oregano, Pak Choi, Paniermehl, Papaya, Paprika, Paprikapulver, Parmesan,
    Passierte Tomaten, Pastinaken, Pesto, Petersilie, Pfeffer, Pfifferlinge, Pfirsiche, Pflaumen,
    Physalis, Pita, Pizza, Pizzateig, Polenta, Pommes, Popcorn, Porree, Pralinen, Pudding,
    Puderzucker, Puten, Putenbrust, Quark, Quinoa, Raclettekäse, Radicchio, Radieschen,
    Rahmspinat, Rapsöl, Räucherlachs, Ravioli, Reibekäse, Reis, Reiswaffeln, Rettich, Rhabarber,
    Ricotta, Rinderfilet, Rinderhack, Rindfleisch, Romanasalat, Rosenkohl, Rosinen, Rosmarin,
    Rotbarsch, Rote Bete, Rotkohl, Rouladen, Rucola, Saft, Sahne, Salami, Salat, Salz,
    Salzstangen, Sandwichbrot, Sardellen, Sauerkraut, Saure Sahne, Schalotten, Schinken,
    Schinkenwürfel, Schmand, Schnittlauch, Schnitzel, Schokoeis, Schokolade, Scholle, Schwein,
    Schweinefleisch, Seebarsch, Seehecht, Seelachs, Seeteufel, Seezunge, Sellerie, Senf, Skyr,
    Sojamilch, Sojasauce, Sonnenblumenkerne, Sonnenblumenöl, Soße, Spaghetti, Spargel, Spätzle,
    Speck, Speisestärke, Spieße, Spinat, Spitzkohl, Sprossen, Steak, Steckrüben, Suppenfleisch,
    Suppenhuhn, Süßkartoffeln, Tahini, Tee, Thunfisch, Thunfischsteak, Thymian, Tiefkühlbeeren,
    Tiefkühlerbsen, Tiefkühlgemüse, Tiefkühlkräuter, Tiefkühlpizza, Tintenfisch, Toast, Toastbrot,
    Tofu, Tomaten, Tomatenmark, Tortellini, Tortillas, Trauben, Traubensaft, Vanilleeis,
    Vanillezucker, Vollkornbrot, Vollkorntoast, Walnüsse, Weingummi, Weintrauben, Weißkohl, Wiener
    Würstchen, Wirsing, Wraps, Wurst, Zander, Zimt, Zitronen, Zucchini, Zucker, Zuckerschoten,
    Zwieback, Zwiebeln`,
  Drogerien: `
    Abschminkpads, Alufolie, Antikalk, Backpapier, Badezusatz, Badreiniger, Batterien, Binden,
    Bodylotion, Conditioner, Deo, Deoroller, Duschgel, Entkalker, Feuchttücher,
    Fleckenentferner, Fleckenmittel, Frischhaltefolie, Gefrierbeutel, Geschirrspültabs,
    Glasreiniger, Haargel, Haarspray, Haarspülung, Haarwachs, Handcreme, Handseife, Kaffeefilter,
    Kerzen, Klarspüler, Klopapier, Kondome, Küchenrolle, Lippenpflege, Make-up, Mascara,
    Müllbeutel, Mundspülung, Nagellack, Nagellackentferner, Pflaster, Putzlappen, Putzmittel,
    Rasierer, Rasierklingen, Rasierschaum, Regeneriersalz, Reiniger, Schwämme, Schwammtücher,
    Seife, Servietten, Shampoo, Sonnencreme, Spülbürste, Spüli, Spülmaschinentabs, Spülmittel,
    Spültabs, Staubsaugerbeutel, Streichhölzer, Tampons, Taschentücher, Toilettenpapier,
    Waschmittel, Wattepads, Wattestäbchen, WC-Reiniger, Weichspüler, Windeln, Zahnbürsten,
    Zahnpasta, Zahnseide, Zewa`,
  Apotheke: `
    Aspirin, Bepanthen, Desinfektionsmittel, Fieberthermometer, Halstabletten, Hustenbonbons,
    Hustensaft, Ibuprofen, Magengel, Magnesium, Medikamente, Nasenspray, Paracetamol, Salbe,
    Schmerztabletten, Tabletten, Verbandszeug, Vitamin D, Vitamine, Wärmepflaster, Wundsalbe`,
  Baumarkt: `
    Abdeckfolie, Acryl, Armatur, Blumenerde, Blumentopf, Blumenzwiebeln, Bohrer, Dübel, Dünger,
    Epoxidharz, Farbe, Farbrolle, Fertigspachtel, Fliesenkleber, Fugenmörtel, Gartenhandschuhe,
    Gartenschlauch, Gießkanne, Gips, Glühbirnen, Glühlampen, Grillkohle, Hacke, Hammer, Holzleim,
    Inbusschlüssel, Kabelbinder, Klarlack, Kohle, Lampe, Leiter, Malerkrepp, Mörtel, Nägel,
    Pflanzen, Pinsel, Rasen, Rasendünger, Rasensamen, Rindenmulch, Saatgut, Säge, Schalter,
    Schleifpapier, Schneckenkorn, Schneckenmittel, Schrauben, Sekundenkleber, Silikon, Spachtel,
    Spachtelmasse, Steckdose, Tapete, Tomatenpflanzen, Verlängerungskabel, Zange`,
  Tierladen: `
    Hundefutter, Hundeknochen, Hundeleckerli, Hundespielzeug, Katzenfutter, Katzenstreu,
    Kotbeutel, Tierfutter, Trockenfutter, Vogelfutter`,
  Getränkemarkt: `
    Bier, Cola, Crémant, Getränke, Limonade, Mineralwasser, Prosecco, Rosé, Rotwein, Sekt,
    Sprudel, Tonic Water, Wasser, Wein, Weißwein`,
};

export type Suggestion = { name: string; topic: string };

export const CATALOG_TOPICS = Object.keys(CATALOG);
export const CATALOG_ITEMS: Suggestion[] = Object.entries(CATALOG).flatMap(([topic, names]) =>
  names.split(",").map((name) => ({ name: name.trim().replace(/\s+/g, " "), topic })),
);
