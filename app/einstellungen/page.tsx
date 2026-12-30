import Link from "next/link";
import { env } from "@/lib/env";
import { requireSession } from "@/lib/supabase";
import { revokeDeviceKey, signOut } from "../actions";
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
    <>
      <header>
        <h1>Einstellungen</h1>
        <Link href="/">Zur Liste</Link>
      </header>

      <h2>Claude, ChatGPT und Grok</h2>
      <div className="card">
        <p>Trag diese Adresse dort als eigenen Konnektor ein und stimme danach hier zu:</p>
        <p><code>{env.appUrl}/api/mcp</code></p>
      </div>

      <h2>Home Assistant und Siri</h2>
      <div className="card stack">
        <p>Jedes Gerät bekommt einen eigenen Schlüssel für <code>{env.appUrl}/api/items</code></p>
        <DeviceKeyForm />
      </div>
      {keys.length > 0 && (
        <ul className="list" style={{ marginTop: ".75rem" }}>
          {keys.map((key) => (
            <li key={key.id}>
              <span className="item">
                <span>
                  {key.label}
                  <small>
                    {key.last_used_at ? `Zuletzt benutzt am ${day(key.last_used_at)}` : "Noch nicht benutzt"}
                  </small>
                </span>
              </span>
              <form action={revokeDeviceKey}>
                <input type="hidden" name="id" value={key.id} />
                <button className="plain" aria-label={`Schlüssel ${key.label} sperren`}>Sperren</button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <h2>Konto</h2>
      <form action={signOut} className="card stack">
        <p>{user.email}</p>
        <button className="plain">Abmelden</button>
      </form>
    </>
  );
}
