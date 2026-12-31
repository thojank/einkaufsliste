import { cookies } from "next/headers";
import { ITEM_COLUMNS, type Item } from "@/lib/items";
import { loadHousehold } from "@/lib/household";
import { findOffers } from "@/lib/prijsprofeet";
import { requireSession } from "@/lib/supabase";
import { readView } from "@/lib/view";
import { AddForm } from "./add-form";
import { Shell } from "./shell";
import { ShoppingList } from "./shopping-list";
import { PageHeader } from "./vianne";

export default async function Page() {
  const { supabase, user } = await requireSession("/");
  const store = await cookies();
  const view = readView((name) => store.get(name)?.value);
  const [open, done, { topics, products }] = await Promise.all([
    supabase.from("items").select(ITEM_COLUMNS).is("done_at", null)
      // Bei gleicher Zeit entscheidet die Kennung, sonst tauschten die Zeilen beim Nachladen.
      .order("created_at").order("id").returns<Item[]>(),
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
    <Shell email={user.email ?? ""}>
      <PageHeader title="Liste" meta={`${open.data.length} Artikel offen`} />
      <AddForm products={products} />
      <ShoppingList
        open={open.data}
        done={done.data}
        topics={topics}
        view={view}
        offers={view.preise ? findOffers(open.data) : Promise.resolve({})}
      />
    </Shell>
  );
}
