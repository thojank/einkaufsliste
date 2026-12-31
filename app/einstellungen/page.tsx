import { env } from "@/lib/env";
import { requireSession } from "@/lib/supabase";
import { revokeDeviceKey, signOut } from "../actions";
import { Shell } from "../shell";
import { Button, CopyField, Field, Icon, List, ListItem, PageHeader, Section } from "../vianne";
import { DeviceKeyForm } from "./device-key-form";

type DeviceKey = { id: string; label: string; created_at: string; last_used_at: string | null };

const day = (value: string) =>
  new Date(value).toLocaleDateString("de-DE", { timeZone: "Europe/Berlin", dateStyle: "medium" });

export default async function Page() {
  const { supabase, user } = await requireSession("/einstellungen");
  const { data: keys, error } = await supabase
    .from("device_keys")
    .select("id, label, created_at, last_used_at")
    .is("revoked_at", null)
    .order("created_at")
    .returns<DeviceKey[]>();
  if (error) throw new Error("Einstellungen nicht lesbar");

  return (
    <Shell email={user.email ?? ""}>
      <PageHeader title="Einstellungen" />

      <Section title="Claude, ChatGPT und Grok">
        <Field label="Adresse" help="Trag sie dort als eigenen Konnektor ein und stimme danach hier zu.">
          <CopyField value={`${env.appUrl}/api/mcp`} />
        </Field>
        <p>
          Mit dem Skill fragt der Assistent klug nach, zum Beispiel nach der Sorte. Lade ihn herunter und füge ihn hinzu:
        </p>
        <ul className="plain">
          <li>Claude: Plugins oder Anpassen, Skills, „Skill hochladen“</li>
          <li>ChatGPT: im Browser unter Plugins, Skills, „Vom Computer hochladen“</li>
          <li>Grok: die Datei in einen Chat geben und bitten, sie als Skill zu speichern</li>
        </ul>
        <div>
          <Button variant="secondary" href="/einkaufsliste-skill.zip" download iconStart={<Icon iconName="download" />}>
            Skill herunterladen
          </Button>
        </div>
      </Section>

      <Section title="Home Assistant und Siri">
        <Field label="Adresse" help="Jedes Gerät bekommt dafür einen eigenen Schlüssel.">
          <CopyField value={`${env.appUrl}/api/items`} />
        </Field>
        <DeviceKeyForm />
        {keys.length > 0 && (
          <div className="panel">
            <List aria-label="Schlüssel">
              {keys.map((key) => (
                <ListItem
                  key={key.id}
                  title={key.label}
                  subtitle={key.last_used_at ? `Zuletzt benutzt am ${day(key.last_used_at)}` : "Noch nicht benutzt"}
                  end={
                    <form action={revokeDeviceKey}>
                      <input type="hidden" name="id" value={key.id} />
                      <Button type="submit" variant="secondary" size="small" aria-label={`Schlüssel ${key.label} sperren`}>
                        Sperren
                      </Button>
                    </form>
                  }
                />
              ))}
            </List>
          </div>
        )}
      </Section>

      <Section title="Konto">
        <p>{user.email}</p>
        <form action={signOut}><Button type="submit" variant="secondary">Abmelden</Button></form>
      </Section>
    </Shell>
  );
}
