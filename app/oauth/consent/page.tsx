import { redirect } from "next/navigation";
import { requireSession } from "@/lib/supabase";
import { decide } from "./actions";

// Hier landet, wer die Liste in Claude, ChatGPT oder Grok verbindet.
export default async function Page({ searchParams }: PageProps<"/oauth/consent">) {
  const id = (await searchParams).authorization_id;
  if (typeof id !== "string") return <Expired />;

  const { supabase, user } = await requireSession(
    `/oauth/consent?authorization_id=${encodeURIComponent(id)}`,
  );
  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (error || !data) return <Expired />;
  if (!("authorization_id" in data)) redirect(data.redirect_url);

  return (
    <>
      <h1>Einkaufsliste verbinden?</h1>
      <div className="card">
        <p><strong>{data.client.name}</strong> möchte Deine Einkaufsliste lesen, Artikel eintragen und abhaken.</p>
        {/* Den Namen wählt die App selbst, die Adresse nicht. */}
        <p className="quiet">Danach geht es weiter zu <strong>{new URL(data.redirect_uri).host}</strong>.</p>
        <p className="quiet">Angemeldet als {user.email}. Stimme nur zu, wenn Du das gerade selbst gestartet hast.</p>
      </div>
      <form action={decide} className="actions" style={{ marginTop: "1rem" }}>
        <input type="hidden" name="authorization_id" value={id} />
        <button name="decision" value="approve">Verbinden</button>
        <button name="decision" value="deny" className="plain">Ablehnen</button>
      </form>
    </>
  );
}

function Expired() {
  return (
    <>
      <h1>Anfrage abgelaufen</h1>
      <p>Starte das Verbinden in Claude, ChatGPT oder Grok noch einmal.</p>
    </>
  );
}
