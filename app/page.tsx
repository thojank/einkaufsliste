import Link from "next/link";
import { ITEM_COLUMNS, type Item } from "@/lib/items";
import { loadHousehold } from "@/lib/household";
import { findOffers } from "@/lib/prijsprofeet";
import { requireSession } from "@/lib/supabase";
import { AddForm } from "./add-form";
import { ShoppingList } from "./shopping-list";

export default async function Page() {
  const { supabase } = await requireSession("/");
  const [open, done, { topics, products }] = await Promise.all([
    supabase.from("items").select(ITEM_COLUMNS).is("done_at", null).order("created_at").returns<Item[]>(),
    supabase
      .from("items")
      .select(ITEM_COLUMNS)
      .not("done_at", "is", null)
      .order("done_at", { ascending: false })
      .limit(15)
      .returns<Item[]>(),
    loadHousehold(supabase),
  ]);
  if (open.error || done.error) throw new Error("Liste nicht lesbar");

  return (
    <>
      <header>
        <h1>Einkaufsliste</h1>
        <nav>
          <Link href="/artikel">Artikel</Link>
          <Link href="/einstellungen">Einstellungen</Link>
        </nav>
      </header>
      <AddForm products={products} />
      <ShoppingList open={open.data} done={done.data} topics={topics} offers={findOffers(open.data)} />
    </>
  );
}
