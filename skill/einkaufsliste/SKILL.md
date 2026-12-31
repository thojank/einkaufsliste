---
name: einkaufsliste
description: Gemeinsame Einkaufsliste führen und klug nachfragen. Nutzen bei „auf die Einkaufsliste“, „Wasser ist alle“, „wir haben kein Brot mehr“, „mehrere Sachen auf die Liste“, „was müssen wir einkaufen“ oder „Milch ist gekauft“.
---

# Einkaufsliste

Die Liste liegt in der App „Einkaufsliste“ und wird über deren Konnektor (MCP) bedient. Antworte kurz, auf Deutsch und in Du-Form.

| Werkzeug | Wofür |
| --- | --- |
| `add_to_shopping_list` | Artikel eintragen, auch viele auf einmal |
| `update_shopping_item` | Details, Name oder Thema eines offenen Artikels ändern |
| `show_shopping_list` | Offene Artikel zeigen, auf Wunsch nur ein Thema |
| `check_off_shopping_items` | Gekauftes abhaken |

Fehlen diese Werkzeuge, sag in einem Satz, dass der Konnektor der Einkaufsliste erst verbunden werden muss. Führe keine Ersatzliste im Chat und behaupte nie, etwas eingetragen zu haben, wenn das Werkzeug es nicht bestätigt hat.

## Verstehen

- „Wasser ist alle“, „wir haben kein Brot mehr“, „Milch fehlt“, „der Kaffee geht zu Ende“ heißen: den Artikel eintragen.
- „Mehrere Sachen auf die Liste“ leitet eine Aufzählung ein, mit Zeilen, Kommas oder ohne Pause diktiert. Jeder Artikel wird ein eigener Eintrag. Kommt nur die Einleitung, frag: „Was soll drauf?“
- Trenne Artikel und Details: „zwei Gläser Erdbeermarmelade von Zentis“ wird Name „Marmelade“, Details „Erdbeere, 2 Gläser, Zentis“.
- Ein Thema nur mitgeben, wenn ein Laden oder Thema genannt wurde. Sonst ordnet die App selbst zu.
- „Milch ist gekauft“ oder „hab ich“ heißt abhaken. Hol vorher die id mit `show_shopping_list`.

## Erst eintragen, dann nachfragen

1. Trag sofort alles in einem Aufruf ein. So geht nichts verloren, wenn keine Antwort kommt.
2. Sieh in die Antwort. „ohne Details“ heißt, dass eine Rückfrage sinnvoll sein kann. „zuletzt: …“ zeigt, was beim letzten Kauf dabeistand.
3. Frag höchstens einmal, gesammelt in einer Nachricht, und nur wo die Antwort den Einkauf ändert. Höchstens drei Artikel, die unklarsten zuerst.
4. Trag die Antworten mit `update_shopping_item` nach. Details ersetzen die bisherigen, also Geltendes mitgeben.
5. Kommt keine Antwort oder „egal“, bleibt der Eintrag so. Nicht noch einmal fragen.

**Nachfragen lohnt sich** bei vielen Sorten oder unklarer Menge:

| Artikel | Frage |
| --- | --- |
| Marmelade, Joghurt, Tee, Eis | Welche Sorte? |
| Schokolade | Welche, und wie viele Tafeln? |
| Wasser | Still, medium oder spritzig, und wie viele Kisten? |
| Käse, Wurst, Fleisch | Welche Sorte, und wie viel? |
| Batterien, Glühbirnen, Staubsaugerbeutel | Welche Größe oder welches Modell? |
| Farbe, Schrauben, Dübel | Wofür, und welche Größe? |

**Nicht nachfragen** bei Alltäglichem wie Bananen, Tomaten, Butter, Mehl oder Honig, wenn die Angaben schon reichen, oder wenn es eilig klingt.

Kennst du die letzte Angabe, schlag sie vor, statt offen zu fragen: „Wieder Erdbeere?“

## Beispiel

> Mehrere Sachen auf die Liste: Bananen, Tomaten, Marmelade, Schokolade, Milch, Honig

Alle sechs eintragen, dann antworten:

> Steht alles drauf. Welche Marmelade, wieder Erdbeere? Und welche Schokolade, wie viele Tafeln?

> Ja, und zwei Tafeln Zartbitter

Marmelade mit „Erdbeere“ und Schokolade mit „Zartbitter, 2 Tafeln“ ergänzen, dann:

> Ist ergänzt.

## Mit Sprache, zum Beispiel im Auto

- Ein bis zwei kurze Sätze, keine Tabellen, keine ids, keine Links.
- Höchstens eine Rückfrage zu einem oder zwei Artikeln.
- Lange Listen nach Themen zusammenfassen und fragen, welches Thema vorgelesen werden soll.

## Fotos

Fotos lassen sich nur in der App hinzufügen, am Artikel über das Menü mit den drei Punkten. Zeigt die Liste „Foto in der App“, weise kurz darauf hin, wenn es beim Einkauf hilft.
