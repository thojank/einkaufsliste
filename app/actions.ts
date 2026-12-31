"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { MAX_ITEMS, splitSpokenText, toDatabaseItems } from "@/lib/items";
import { requireSession } from "@/lib/supabase";

export type FormState = { error?: string; key?: string };

const id = z.uuid();
const topicName = z.string().trim().min(1).max(50);

/** Trägt getippten Text ein. Mit whole bleibt „Salz und Pfeffer“ ein Artikel. */
export async function addItems(text: string, whole = false): Promise<FormState> {
  const typed = z.string().parse(text);
  const names = whole ? [typed.trim()].filter(Boolean) : splitSpokenText(typed);
  if (names.length === 0) return { error: "Schreib erst einen Artikel." };
  if (names.length > MAX_ITEMS || names.some((name) => name.length > 200)) {
    return { error: "Das ist zu lang. Bitte in mehreren Schritten eintragen." };
  }
  const { supabase } = await requireSession();
  // Ohne Themen klappt das Eintragen trotzdem, nur „von Ikea“ wird dann nicht erkannt.
  const { data: topics } = await supabase.from("topics").select("name");
  const { error } = await supabase.rpc("add_items", {
    p_items: toDatabaseItems(names.map((name) => ({ name })), topics?.map((t) => t.name as string)),
    p_source: "app",
  });
  if (error) {
    console.error("Eintragen", error.code, error.message);
    return { error: "Das Eintragen hat nicht geklappt. Bitte noch einmal versuchen." };
  }
  revalidatePath("/", "layout");
  return {};
}

export async function setDone(itemId: string, done: boolean): Promise<FormState> {
  const { supabase } = await requireSession();
  const { error } = await supabase
    .from("items")
    .update({ done_at: done ? new Date().toISOString() : null })
    .eq("id", id.parse(itemId));
  // 23505: Der Artikel steht inzwischen neu und offen auf der Liste.
  if (error?.code === "23505") return { error: "Der Artikel steht schon wieder offen auf der Liste." };
  if (error) {
    console.error("Abhaken", error.code, error.message);
    return { error: "Das hat nicht geklappt. Bitte noch einmal versuchen." };
  }
  revalidatePath("/");
  return {};
}

export async function setTopic(itemId: string, topic: string): Promise<FormState> {
  const { supabase } = await requireSession();
  const { error } = await supabase
    .from("items")
    .update({ topic: topicName.parse(topic) })
    .eq("id", id.parse(itemId));
  if (error) {
    console.error("Thema ändern", error.code, error.message);
    return { error: "Das Thema ließ sich nicht ändern." };
  }
  revalidatePath("/");
  return {};
}

export async function createDeviceKey(_: FormState, form: FormData): Promise<FormState> {
  const label = topicName.safeParse(form.get("label"));
  if (!label.success) return { error: "Gib dem Gerät einen Namen." };
  const { supabase } = await requireSession("/einstellungen");
  const { data, error } = await supabase.rpc("create_device_key", { p_label: label.data });
  if (error) {
    console.error("Geräteschlüssel", error.code, error.message);
    return { error: "Der Schlüssel ließ sich nicht anlegen." };
  }
  revalidatePath("/einstellungen");
  return { key: data as string };
}

export async function revokeDeviceKey(form: FormData) {
  const { supabase } = await requireSession("/einstellungen");
  const { error } = await supabase.rpc("revoke_device_key", { p_id: id.parse(form.get("id")) });
  if (error) throw new Error("Der Schlüssel ließ sich nicht sperren");
  revalidatePath("/einstellungen");
}

export async function signOut() {
  const { supabase } = await requireSession();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
