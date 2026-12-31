# Einrichten

## 1. Datenbank bei Supabase

1. Projekt in einer EU-Region anlegen und verbinden:
   ```
   npm install
   npx supabase login
   npx supabase link --project-ref <Kennung>
   npx supabase db push
   ```
2. Authentication, Sign In / Providers: neue Registrierungen ausschalten („Allow new users to sign up“).
3. Authentication, Users: je Person ein Konto mit E-Mail und Passwort anlegen und als bestätigt markieren.
4. Im SQL-Editor den Haushalt anlegen:
   ```sql
   select private.setup_household('Zuhause', array['erste@example.org', 'zweite@example.org']);
   ```
5. Authentication, OAuth Server: einschalten, Pfad `/oauth/consent`, dynamische Registrierung erlauben.
6. Project Settings, JWT Keys: Der aktive Schlüssel muss asymmetrisch sein (ES256 oder RS256). Mit dem alten HS256-Schlüssel lehnt die App Assistenten ab.

## 2. App bei Vercel

1. Dieses Repo in Vercel importieren.
2. Die Werte aus `.env.example` als Umgebungsvariablen setzen. `NEXT_PUBLIC_APP_URL` ist die feste Adresse der App. Nach jeder Änderung neu bereitstellen.
3. In Supabase unter Authentication, URL Configuration dieselbe Adresse als Site URL eintragen.
4. Adresse auf dem iPhone in Safari öffnen, anmelden, Teilen, „Zum Home-Bildschirm“.

## 3. Claude, ChatGPT und Grok

Überall dieselbe Adresse als eigenen Konnektor eintragen und danach in der App zustimmen:

`https://DEINE-APP.vercel.app/api/mcp`

- **Claude:** Einstellungen, Konnektoren, eigenen Konnektor hinzufügen
- **ChatGPT:** im Browser unter Plugins, „Add custom MCP server“, Anmeldung über OAuth. ChatGPT fragt vor dem Eintragen standardmäßig nach.
- **Grok:** [grok.com/connectors](https://grok.com/connectors), New Connector, Custom

Zum Testen: „Setz Kaffee auf die Einkaufsliste.“ Erst als Text, dann mit Sprache.

Der Skill `skill/einkaufsliste/SKILL.md` sorgt für Rückfragen wie „Welche Marmelade, wieder Erdbeere?“. In der App liegt er unter Einstellungen als ZIP zum Herunterladen. Nach einer Änderung `npm run skill` ausführen, das packt das ZIP neu.

- **Claude:** unter Plugins oder Anpassen bei Skills „Skill hochladen“, das ZIP wählen
- **ChatGPT:** im Browser unter Plugins, Skills, Hinzufügen, vom Computer hochladen. Laut Berichten nicht in jedem Tarif verfügbar.
- **Grok:** die Datei `SKILL.md` in einen Chat geben: „Speichere das als Skill.“

Ohne Skill gelten die Kurzfassung in den Hinweisen des Konnektors und die Beschreibungen der Werkzeuge.

## 4. Siri

1. In der App unter Einstellungen einen Schlüssel „iPhone“ anlegen und kopieren.
2. In der Kurzbefehle-App einen Kurzbefehl „Einkaufsliste“ bauen:
   1. **Text diktieren**, Sprache Deutsch
   2. **Inhalte von URL abrufen:** `https://DEINE-APP.vercel.app/api/items`, Methode POST, Header `Authorization` mit dem Wert `Bearer ekl_...`, Anfragetext JSON mit `text` = Diktierter Text und `source` = `siri`
   3. **Wörterbuchwert abrufen:** `message`
   4. **Text sprechen**
3. „Hey Siri, Einkaufsliste“ sagen und auf die Nachfrage die Artikel nennen.

## 5. Google Home über Home Assistant

Google Home schreibt Listen nur in Google Notizen. Home Assistant holt die Einträge dort ab und schickt sie an die App.

1. In der Google-Home-App unter „Notizen und Listen“ Google Notizen wählen. „Hey Google, setz Butter auf die Einkaufsliste“ sagen und prüfen, dass der Eintrag in Google Notizen ankommt.
2. Empfohlen: ein eigenes Google-Konto anlegen und nur die Einkaufsliste mit ihm teilen. Der Zugang aus Schritt 3 öffnet alle Notizen des Kontos.
3. In Home Assistant über HACS [Google Keep Sync](https://github.com/watkins-matt/home-assistant-google-keep-sync) installieren und die Einkaufsliste auswählen. Das Abfrageintervall steht auf 15 Minuten und lässt sich in den Optionen verkürzen.
4. In der App einen Schlüssel „Home Assistant“ anlegen. In `secrets.yaml` eintragen:
   ```yaml
   einkaufsliste_schluessel: "Bearer ekl_..."
   ```
5. `homeassistant/einkaufsliste.yaml` nach `packages/` kopieren, Adresse und Listenname anpassen. In `configuration.yaml` muss stehen:
   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```
6. Home Assistant neu starten.

Übertragene Einträge werden in Google Notizen abgehakt. Google Home kann die Liste deshalb füllen, aber nicht vorlesen. Google Keep Sync nutzt keine offizielle Schnittstelle von Google und kann ausfallen. Die Einträge bleiben dann in Google Notizen stehen und werden später nachgeholt.

Getestet mit Home Assistant 2026.12 und dessen eingebauter Einkaufsliste anstelle von Google Notizen.

## Lokal entwickeln

Braucht Node 22, Docker und `psql`.

```
npm install
npm run db:key       # einmalig, erzeugt supabase/signing_keys.json
npm run db:start
cp .env.example .env.local   # Schlüssel aus der Ausgabe eintragen
npm run dev
npm test
```

Für `npm run test:integration` müssen Supabase und die App laufen, und `SUPABASE_SECRET_KEY` muss in `.env.local` stehen.
