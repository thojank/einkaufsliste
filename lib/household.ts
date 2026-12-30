import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Product } from "./suggest";
import { DEFAULT_TOPICS } from "./topics";

/** Themen in eigener Reihenfolge und alle bekannten Artikel, häufige zuerst. */
export async function loadHousehold(supabase: SupabaseClient) {
  const [topics, products] = await Promise.all([
    supabase.from("topics").select("name").order("position"),
    supabase
      .from("products")
      .select("name, topic, aliases, uses")
      .order("uses", { ascending: false })
      .order("name")
      .limit(1000)
      .returns<Product[]>(),
  ]);
  if (topics.error || products.error) throw new Error("Artikel nicht lesbar");
  return {
    topics: topics.data.length ? topics.data.map((t) => t.name as string) : DEFAULT_TOPICS,
    products: products.data,
  };
}
