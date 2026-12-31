"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { MAX_ITEMS, MAX_NOTE, toDatabaseItems } from "@/lib/items";
import { isPhotoPath, PHOTO_BUCKET, photoPath } from "@/lib/photos";
import { splitSpokenText } from "@/lib/spoken";
import { requireSession } from "@/lib/supabase";
import { VIEW_PARTS, type ViewPart } from "@/lib/view";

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

export async function setNote(itemId: string, note: string): Promise<FormState> {
  const text = z.string().trim().max(MAX_NOTE).safeParse(note);
  if (!text.success) return { error: `Höchstens ${MAX_NOTE} Zeichen.` };
  const { supabase } = await requireSession();
  const { error } = await supabase.from("items").update({ note: text.data || null }).eq("id", id.parse(itemId));
  if (error) {
    console.error("Details", error.code, error.message);
    return { error: "Die Details ließen sich nicht speichern." };
  }
  revalidatePath("/");
  return {};
}

export async function addPhoto(itemId: string, form: FormData): Promise<FormState> {
  const failed = { error: "Das Foto ließ sich nicht speichern." };
  const photo = form.get("photo");
  if (!(photo instanceof File) || photo.size === 0) return failed;
  const bytes = new Uint8Array(await photo.arrayBuffer());
  // Jedes JPEG beginnt mit diesen drei Bytes.
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return failed;

  const { supabase } = await requireSession();
  const item = await supabase.from("items").select("household_id").eq("id", id.parse(itemId)).single();
  if (item.error) return failed;
  const path = photoPath(item.data.household_id as string);
  const bucket = supabase.storage.from(PHOTO_BUCKET);
  const upload = await bucket.upload(path, bytes, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (upload.error) {
    console.error("Foto hochladen", upload.error.message);
    return failed;
  }
  const { error } = await supabase.rpc("add_item_photo", { p_item: itemId, p_path: path });
  if (error) {
    console.error("Foto zuordnen", error.code, error.message);
    await bucket.remove([path]);
    return failed;
  }
  revalidatePath("/");
  return {};
}

export async function removePhoto(itemId: string, path: string): Promise<FormState> {
  if (!isPhotoPath(path)) return { error: "Das Foto gibt es nicht." };
  const { supabase } = await requireSession();
  const { error } = await supabase.rpc("remove_item_photo", { p_item: id.parse(itemId), p_path: path });
  if (error) {
    console.error("Foto entfernen", error.code, error.message);
    return { error: "Das Foto ließ sich nicht entfernen." };
  }
  // Bleibt die Datei liegen, stört das niemanden: Am Artikel hängt sie nicht mehr.
  const { error: leftover } = await supabase.storage.from(PHOTO_BUCKET).remove([path]);
  if (leftover) console.error("Foto löschen", leftover.message);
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

/** Blendet Preise oder Details auf diesem Gerät ein oder aus. */
export async function setView(part: ViewPart, on: boolean): Promise<FormState> {
  const store = await cookies();
  store.set(z.enum(VIEW_PARTS).parse(part), z.boolean().parse(on) ? "an" : "aus", {
    maxAge: 365 * 24 * 60 * 60, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production",
  });
  return {};
}
