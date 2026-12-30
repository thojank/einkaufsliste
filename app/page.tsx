import Link from "next/link";
import { ITEM_COLUMNS, type Item } from "@/lib/items";
import { requireSession } from "@/lib/supabase";
import { ShoppingList } from "./shopping-list";

export default async function Page() {
  const { supabase } = await requireSession("/");
  const [open, done] = await Promise.all([
    supabase.from("items").select(ITEM_COLUMNS).is("done_at", null).order("created_at").returns<Item[]>(),
    supabase
      .from("items")
      .select(ITEM_COLUMNS)
      .not("done_at", "is", null)
      .order("done_at", { ascending: false })
      .limit(15)
      .returns<Item[]>(),
  ]);
  if (open.error || done.error) throw new Error("Liste nicht lesbar");

  return (
    <>
      <header>
        <h1>Einkaufsliste</h1>
        <Link href="/einstellungen">Einstellungen</Link>
      </header>
      <ShoppingList open={open.data} done={done.data} />
    </>
  );
}
