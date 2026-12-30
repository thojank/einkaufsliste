import { anonymousClient } from "@/lib/supabase";
import { deviceRequestSchema, type Item, toDatabaseItems } from "@/lib/items";

// Für Geräte ohne Anmeldung: Home Assistant und Siri-Kurzbefehle.

function deviceKey(request: Request): string | null {
  return /^Bearer (ekl_[0-9a-f]{64})$/i.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;
}

const unauthorized = () =>
  Response.json({ error: "Geräteschlüssel fehlt oder ist ungültig" }, { status: 401 });

function databaseError(error: { code?: string; message: string }) {
  if (error.code === "28000") return unauthorized();
  console.error("Datenbankfehler", error.code, error.message);
  return Response.json({ error: "Liste gerade nicht erreichbar" }, { status: 502 });
}

const publicItem = (item: Item) => ({ id: item.id, name: item.name, topic: item.topic });

export async function POST(request: Request) {
  const key = deviceKey(request);
  if (!key) return unauthorized();

  const body = deviceRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json(
      { error: "1 bis 50 Artikel in text oder items erwartet" },
      { status: 400 },
    );
  }

  const { data, error } = await anonymousClient().rpc("add_items_with_key", {
    p_key: key,
    p_items: toDatabaseItems(body.data.items),
    p_source: body.data.source,
  });
  if (error) return databaseError(error);

  const items = data as Item[];
  // „message“ kann ein Kurzbefehl direkt vorlesen.
  return Response.json({
    message: `${items.map((item) => item.name).join(", ")} steht auf der Liste.`,
    items: items.map(publicItem),
  });
}

export async function GET(request: Request) {
  const key = deviceKey(request);
  if (!key) return unauthorized();
  const { data, error } = await anonymousClient().rpc("open_items_with_key", { p_key: key });
  if (error) return databaseError(error);
  const items = data as Item[];
  return Response.json({
    message: items.length ? items.map((item) => item.name).join(", ") : "Die Liste ist leer.",
    items: items.map(publicItem),
  });
}
