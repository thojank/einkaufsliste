"use server";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/supabase";

export async function decide(form: FormData) {
  const id = String(form.get("authorization_id"));
  const { supabase } = await requireSession(
    `/oauth/consent?authorization_id=${encodeURIComponent(id)}`,
  );
  const options = { skipBrowserRedirect: true };
  const { data, error } =
    form.get("decision") === "approve"
      ? await supabase.auth.oauth.approveAuthorization(id, options)
      : await supabase.auth.oauth.denyAuthorization(id, options);
  // Ohne gültige Kennung zeigt die Seite „Anfrage abgelaufen“.
  if (error || !data) redirect("/oauth/consent");
  redirect(data.redirect_url);
}
