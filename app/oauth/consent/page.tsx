import { redirect } from "next/navigation";
import { requireSession } from "@/lib/supabase";
import { Button, EmptyState, PageContent, PageHeader } from "../../vianne";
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
    <main>
      <PageContent width="formular">
        <PageHeader title="Einkaufsliste verbinden?" />
        <div className="stack">
          <p><strong>{data.client.name}</strong> möchte Deine Einkaufsliste lesen, Artikel eintragen und abhaken.</p>
          {/* Den Namen wählt die App selbst, die Adresse nicht. */}
          <p className="help">Danach geht es weiter zu <strong>{new URL(data.redirect_uri).host}</strong>.</p>
          <p className="help">Angemeldet als {user.email}. Stimme nur zu, wenn Du das gerade selbst gestartet hast.</p>
        </div>
        <form action={decide} className="actions">
          <input type="hidden" name="authorization_id" value={id} />
          <Button type="submit" name="decision" value="approve">Verbinden</Button>
          <Button type="submit" name="decision" value="deny" variant="secondary">Ablehnen</Button>
        </form>
      </PageContent>
    </main>
  );
}

function Expired() {
  return (
    <main>
      <EmptyState kind="fehler" size="seite" title="Anfrage abgelaufen">
        Starte das Verbinden in Claude, ChatGPT oder Grok noch einmal.
      </EmptyState>
    </main>
  );
}
