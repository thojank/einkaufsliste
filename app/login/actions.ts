"use server";
import { redirect } from "next/navigation";
import { safeReturnTo } from "@/lib/return-to";
import { sessionClient } from "@/lib/supabase";
import type { FormState } from "../actions";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await sessionClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  if (error?.code === "invalid_credentials") return { error: "E-Mail oder Passwort stimmt nicht." };
  if (error) {
    console.error("Anmelden", error.code, error.message);
    return { error: "Die Anmeldung geht gerade nicht. Bitte gleich noch einmal versuchen." };
  }
  redirect(safeReturnTo(form.get("weiter")));
}
