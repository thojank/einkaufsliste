# Einkaufsliste

Gemeinsame Einkaufsliste für einen Haushalt, nach Themen gruppiert und per Sprache bedienbar. Läuft auf Vercel, die Daten liegen in Supabase.

| Weg | Wie |
|---|---|
| Handy und Computer | Webseite, auf dem iPhone zum Home-Bildschirm hinzufügen |
| Claude, ChatGPT, Grok | MCP unter `/api/mcp`, Anmeldung mit dem eigenen Konto |
| Google Home | Google Notizen, dann Home Assistant, dann `/api/items` |
| Siri | Kurzbefehl, der diktierten Text an `/api/items` schickt |

Einrichten: [docs/einrichten.md](docs/einrichten.md)

## Aufbau

- `supabase/migrations/`: Tabellen, Rechte und die Funktionen zum Eintragen. Die Datenbank entscheidet, wer was darf.
- `app/page.tsx`, `app/shopping-list.tsx`: die Liste
- `app/vianne.tsx`, `app/theme/`: Oberfläche aus dem Design System Vianne mit dem Theme `einkaufsapp-basic`. `app/globals.css` enthält nur, was dort fehlt.
- `app/api/mcp/route.ts`: Werkzeuge für Assistenten (zeigen, eintragen, abhaken)
- `app/api/items/route.ts`: Eingang für Geräte mit eigenem Schlüssel
- `app/oauth/consent/`: Zustimmung, wenn ein Assistent verbunden wird
- `lib/catalog.ts`: allgemeiner Artikelkatalog für Vorschläge beim Tippen und für das Thema neuer Artikel.
- `lib/prijsprofeet.ts`: Angebotspreise von Aldi Nord, Denns, Penny und Netto, alle sechs Stunden neu. `lib/offer-match.ts` ordnet sie Artikeln zu.
- `lib/suggest.ts`: Vorschläge, eigene Artikel zuerst, die häufigsten oben.
- Tabelle `topics`: eigene Themen und ihre Reihenfolge. Ohne Einträge gelten die Themen des Katalogs.
- Tabelle `products`: alles, was schon einmal auf der Liste stand, mit Thema, Häufigkeit und anderen Schreibweisen. Umsortieren merkt sie sich.
- `homeassistant/einkaufsliste.yaml`: Brücke für Google Home

## Regeln

- Einträge werden abgehakt, nie gelöscht.
- Niemand kann sich selbst registrieren.
- Geräteschlüssel liegen nur als Hash in der Datenbank und lassen sich einzeln sperren.
- Assistenten dürfen die Liste bearbeiten, aber keine Geräteschlüssel sehen oder anlegen.

## Schnittstelle für Geräte

```
POST /api/items
Authorization: Bearer ekl_...

{ "text": "Milch und Spachtel", "source": "siri" }
{ "items": ["Salz und Pfeffer", { "name": "Fertigspachtel", "topic": "Baumarkt", "link": "https://..." }] }
```

`text` wird an Kommas und „und“ zerlegt, `items` nicht. `GET /api/items` liefert die offenen Artikel. Die Antwort enthält immer `message` zum Vorlesen.
