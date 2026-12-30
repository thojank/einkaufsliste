import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "./env";

/** Für Seiten und Aktionen: angemeldet über die Cookies des Browsers. */
export async function sessionClient() {
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (all) => {
        try {
          for (const { name, value, options } of all) store.set(name, value, options);
        } catch {
          // Beim reinen Anzeigen darf Next.js keine Cookies setzen, das erledigt proxy.ts.
        }
      },
    },
  });
}

/** Wie sessionClient, schickt aber Nichtangemeldete zur Anmeldung. */
export async function requireSession(returnTo = "/") {
  const supabase = await sessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/login?weiter=${encodeURIComponent(returnTo)}`);
  return { supabase, user: data.user };
}

/** Für MCP: handelt mit dem Token des Menschen, es gelten seine Rechte in der Datenbank. */
export function tokenClient(token: string) {
  return createClient(env.supabaseUrl, env.supabaseKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Für Geräte: ohne Anmeldung, die Datenbank prüft den Geräteschlüssel. */
export function anonymousClient() {
  return createClient(env.supabaseUrl, env.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
