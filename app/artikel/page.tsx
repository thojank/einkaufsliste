import { loadHousehold } from "@/lib/household";
import { requireSession } from "@/lib/supabase";
import { Shell } from "../shell";
import { PageHeader } from "../vianne";
import { ProductList } from "./product-list";

export default async function Page() {
  const { supabase, user } = await requireSession("/artikel");
  const [household, open] = await Promise.all([
    loadHousehold(supabase),
    supabase.from("items").select("name").is("done_at", null),
  ]);
  if (open.error) throw new Error("Liste nicht lesbar");
  return (
    <Shell email={user.email ?? ""}>
      <PageHeader title="Unsere Artikel" description="Antippen setzt den Artikel auf die Liste." />
      <ProductList {...household} open={open.data.map((item) => item.name as string)} />
    </Shell>
  );
}
