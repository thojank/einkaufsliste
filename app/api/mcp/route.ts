import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { env } from "@/lib/env";
import { ITEM_COLUMNS, type Item, MAX_ITEMS, newItemSchema, toDatabaseItems } from "@/lib/items";
import { verifyToken } from "@/lib/mcp-auth";
import { tokenClient } from "@/lib/supabase";
import { DEFAULT_TOPICS, topicOrder } from "@/lib/topics";

// Gilt auch ohne den Skill, denn die meisten Assistenten lesen diese Hinweise mit.
const INSTRUCTIONS = `Gemeinsame Einkaufsliste eines Haushalts. Antworte kurz, auf Deutsch und in Du-Form.
- „Wasser ist alle“, „wir haben kein Brot mehr“ oder „Milch fehlt“ heißt: auf die Liste setzen.
- Mehrere Artikel in einem Aufruf eintragen, jeden als eigenen Eintrag.
- Erst eintragen, dann höchstens einmal gesammelt nachfragen, und nur wo Sorte oder Menge beim Einkauf wirklich zählt (Marmelade, Schokolade, Wasser). Bei Bananen oder Butter nicht fragen.
- Steht bei einem Artikel „zuletzt: …“, genau das vorschlagen.
- Antworten mit update_shopping_item als Details nachtragen. Kommt keine Antwort, bleibt alles, wie es ist.`;

type ToolContext = { http?: { authInfo?: { token: string } } };

function database(context: ToolContext) {
  const token = context.http?.authInfo?.token;
  if (!token) throw new Error("Nicht angemeldet");
  return tokenClient(token);
}

const reply = (text: string) => ({ content: [{ type: "text" as const, text }] });

function failure(action: string, error: { code?: string; message: string }) {
  console.error(action, error.code, error.message);
  return { ...reply(`${action} hat nicht geklappt. Es wurde nichts geändert.`), isError: true };
}

const describe = (item: Item) =>
  [
    `- ${item.name}`,
    item.note && `(${item.note})`,
    item.link,
    item.photos.length > 0 && `[${item.photos.length === 1 ? "1 Foto" : `${item.photos.length} Fotos`} in der App]`,
    `[id: ${item.id}]`,
  ]
    .filter(Boolean)
    .join(" ");

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "show_shopping_list",
      {
        title: "Einkaufsliste zeigen",
        description:
          "Zeigt alle offenen Artikel der gemeinsamen Einkaufsliste, nach Themen gruppiert. Nutzen bei: Was steht auf der Einkaufsliste? Was brauche ich aus dem Baumarkt?",
        inputSchema: z.object({
          topic: z.string().optional().describe("Nur dieses Thema, zum Beispiel Baumarkt"),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ topic }, context) => {
        let query = database(context).from("items").select(ITEM_COLUMNS).is("done_at", null);
        if (topic) query = query.eq("topic", topic);
        const [{ data, error }, own] = await Promise.all([
          query.order("created_at").returns<Item[]>(),
          database(context).from("topics").select("name").order("position"),
        ]);
        if (error ?? own.error) return failure("Lesen", (error ?? own.error)!);
        const topics = own.data?.length ? own.data.map((t) => t.name as string) : DEFAULT_TOPICS;
        const footer = `Vorhandene Themen: ${topics.join(", ")}`;
        if (!data?.length) return reply(`Es steht nichts auf der Liste.\n\n${footer}`);
        const byTopic = topicOrder(topics);
        const groups = Map.groupBy(data, (item) => item.topic);
        return reply(
          [
            ...[...groups]
              .sort(([a], [b]) => byTopic(a, b))
              .map(([name, items]) => `${name}:\n${items.map(describe).join("\n")}`),
            footer,
          ].join("\n\n"),
        );
      },
    );

    server.registerTool(
      "add_to_shopping_list",
      {
        title: "Auf die Einkaufsliste setzen",
        description:
          "Setzt einen oder mehrere Artikel auf die gemeinsame Einkaufsliste. Nutzen bei: Setz Kaffee auf die Einkaufsliste. Wasser ist alle. Mehrere Sachen auf die Liste: Bananen, Milch, Honig. Jeder Artikel ist ein eigener Eintrag. Steht er schon offen darauf, entsteht kein zweiter.",
        inputSchema: z.object({
          items: z
            .array(
              newItemSchema.extend({
                name: newItemSchema.shape.name.describe("Artikel mit Menge, zum Beispiel: 2 Liter Milch"),
                topic: newItemSchema.shape.topic.describe(
                  "Laden oder Thema, nur wenn ausdrücklich genannt. Sonst weglassen, die Liste ordnet selbst zu.",
                ),
                note: newItemSchema.shape.note.describe("Details wie Sorte, Menge, Marke oder wofür"),
                link: newItemSchema.shape.link.describe("Verweis, zum Beispiel auf eine Aufgabe"),
              }),
            )
            .min(1)
            .max(MAX_ITEMS),
        }),
        annotations: {
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
      },
      async ({ items }, context) => {
        const supabase = database(context);
        const { data, error } = await supabase.rpc("add_items", {
          p_items: toDatabaseItems(items),
          p_source: "assistent",
        });
        if (error) return failure("Eintragen", error);
        const added = data as Item[];

        // Was beim letzten Kauf dabeistand, hilft beim Nachfragen: „Wieder Erdbeere?“
        const open = added.filter((item) => !item.note).map((item) => item.name);
        const { data: earlier } = open.length
          ? await supabase
              .from("items")
              .select("name, note")
              .in("name", open)
              .not("done_at", "is", null)
              .not("note", "is", null)
              .order("created_at", { ascending: false })
              .limit(200)
          : { data: [] };
        const last = new Map([...(earlier ?? [])].reverse().map((item) => [item.name as string, item.note as string]));

        return reply(
          [
            "Steht auf der Liste:",
            ...added.map((item) => {
              const details = item.note
                ? `Details: ${item.note}`
                : last.has(item.name) ? `ohne Details, zuletzt: ${last.get(item.name)}` : "ohne Details";
              return `- ${item.name} (${item.topic}), ${details} [id: ${item.id}]`;
            }),
          ].join("\n"),
        );
      },
    );

    server.registerTool(
      "update_shopping_item",
      {
        title: "Artikel ergänzen oder ändern",
        description:
          "Ergänzt oder ändert einen offenen Artikel: Details wie Sorte, Menge oder Marke, Name oder Thema. Nutzen nach einer Rückfrage oder bei: Bei der Marmelade bitte Erdbeere. Nimm vom Wasser zwei Kisten. Die id kommt aus add_to_shopping_list oder show_shopping_list. Nur angeben, was sich ändert.",
        inputSchema: z.object({
          id: z.uuid(),
          note: newItemSchema.shape.note.describe("Alle Details zusammen, ersetzt die bisherigen. Bisherige also mitgeben, wenn sie weiter gelten."),
          name: newItemSchema.shape.name.optional().describe("Neuer Name, nur bei einem Tippfehler oder anderem Artikel"),
          topic: newItemSchema.shape.topic.describe("Eines der vorhandenen Themen aus show_shopping_list"),
        }),
        annotations: {
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
      },
      async ({ id, topic, ...changes }, context) => {
        const supabase = database(context);
        let known: string | undefined;
        if (topic) {
          const own = await supabase.from("topics").select("name");
          if (own.error) return failure("Ändern", own.error);
          const topics = own.data.length ? own.data.map((t) => t.name as string) : DEFAULT_TOPICS;
          known = topics.find((name) => name.toLocaleLowerCase("de") === topic.toLocaleLowerCase("de"));
          if (!known) return { ...reply(`Das Thema gibt es nicht. Vorhanden: ${topics.join(", ")}`), isError: true };
        }
        const update = { ...changes, ...(known && { topic: known }) };
        if (Object.values(update).every((value) => value === undefined)) {
          return { ...reply("Es fehlt, was geändert werden soll."), isError: true };
        }
        const { data, error } = await supabase
          .from("items").update(update).eq("id", id).is("done_at", null)
          .select(ITEM_COLUMNS).returns<Item[]>();
        if (error?.code === "23505") {
          return { ...reply("So ein Artikel steht schon offen auf der Liste. Es wurde nichts geändert."), isError: true };
        }
        if (error) return failure("Ändern", error);
        if (!data[0]) return { ...reply("Dieser Artikel steht nicht offen auf der Liste."), isError: true };
        return reply(`Geändert (${data[0].topic}):\n${describe(data[0])}`);
      },
    );

    server.registerTool(
      "check_off_shopping_items",
      {
        title: "Artikel abhaken",
        description:
          "Hakt gekaufte Artikel auf der Einkaufsliste ab. Die ids vorher mit show_shopping_list holen. Nichts wird gelöscht, in der App lässt sich das Abhaken zurücknehmen.",
        inputSchema: z.object({ ids: z.array(z.uuid()).min(1).max(MAX_ITEMS) }),
        annotations: {
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
      },
      async ({ ids }, context) => {
        const { data, error } = await database(context)
          .from("items")
          .update({ done_at: new Date().toISOString() })
          .in("id", ids)
          .is("done_at", null)
          .select("name");
        if (error) return failure("Abhaken", error);
        if (data.length === 0) return reply("Keiner dieser Artikel steht noch offen auf der Liste.");
        return reply(`Abgehakt: ${data.map((item) => item.name).join(", ")}`);
      },
    );
  },
  {
    serverInfo: { name: "einkaufsliste", version: "0.2.0" },
    instructions: INSTRUCTIONS,
  },
);

const secured = (request: Request) =>
  withMcpAuth(handler, verifyToken, {
    required: true,
    resourceUrl: env.appUrl,
    resourceMetadataPath: "/.well-known/oauth-protected-resource/api/mcp",
  })(request);

export { secured as DELETE, secured as GET, secured as POST };
