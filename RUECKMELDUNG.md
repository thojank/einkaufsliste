# Rückmeldung an Vianne

| Art | Baustein oder Regel | Wofür gebraucht | Ersatzweise verwendet | Vianne | Status |
| --- | --- | --- | --- | --- | --- |
| Fehler in Komponente | Logo: Füllregel evenodd | Markenzeichen eines Themes mit überlappenden Pfaden | eigenes CSS mit `fill-rule: nonzero` | React 1.2.0 | offen |
| fehlende Variante | Combobox: freier Text mit Vorschlägen | mehrere Einträge in einem Feld tippen, Vorschlag nur für den letzten Teil | `Input` mit eigener Vorschlagsliste | React 1.2.0 | offen |
| fehlende Variante | ListItem: lange Titel umbrechen | Listenzeile mit Checkbox, deren Name ganz lesbar sein muss | `List` mit eigener Zeile | React 1.2.0 | offen |
| fehlende Variante | Button: Hover auf Touch-Geräten | Knopf bleibt nach dem Antippen im Hover-Zustand, primary sieht dann aus wie secondary | nichts | React 1.2.0 | offen |
| fehlende Variante | Paket: Einbinden in Next.js | Server-Komponenten brauchen „use client“, außerdem lädt jede Seite das ganze Paket (rund 330 KB komprimiert) | eigene Client-Datei, die Bausteine weitergibt | React 1.2.0 | offen |

## Abgleich

| Punkt der Aufgabe | Vianne-Baustein | vollständig? |
| --- | --- | --- |
| Theme einbinden | system.css, Theme-Datei, VianneProvider | teilweise: Markenzeichen, siehe Rückmeldung |
| Rahmen und Navigation | Header, TopNav, UserMenu, PageContent | ja |
| Artikel eintragen | Field, Input, Button | teilweise: Vorschläge, siehe Rückmeldung |
| Liste mit Abhaken | Section, List, Checkbox, Menu, Accordion | teilweise: Zeile, siehe Rückmeldung |
| Meldungen und leere Zustände | Banner, EmptyState | ja |
| Einstellungen und Anmeldung | CopyField, ListItem, Field, Logo | ja |
