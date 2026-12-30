import Link from "next/link";
import { loadHousehold } from "@/lib/household";
import { requireSession } from "@/lib/supabase";
import { ProductList } from "./product-list";

export default async function Page() {
  const { supabase } = await requireSession("/artikel");
  const [household, open] = await Promise.all([
    loadHousehold(supabase),
    supabase.from("items").select("name").is("done_at", null),
  ]);
  if (open.error) throw new Error("Liste nicht lesbar");
  return (
    <>
      <header>
        <h1>Unsere Artikel</h1>
        <Link href="/">Zur Liste</Link>
      </header>
      <ProductList {...household} open={open.data.map((item) => item.name as string)} />
    </>
  );
}
