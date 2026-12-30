import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { env } from "@/lib/env";
import { ITEM_COLUMNS, type Item, MAX_ITEMS, newItemSchema, toDatabaseItems } from "@/lib/items";
import { verifyToken } from "@/lib/mcp-auth";
import { tokenClient } from "@/lib/supabase";
import { DEFAULT_TOPICS, topicOrder } from "@/lib/topics";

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
  [`- ${item.name}`, item.note && `(${item.note})`, item.link, `[id: ${item.id}]`]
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
          "Setzt einen oder mehrere Artikel auf die gemeinsame Einkaufsliste. Nutzen bei: Setz Kaffee auf die Einkaufsliste. Pack Milch und Brot auf die Liste. Jeder Artikel ist ein eigener Eintrag. Steht er schon offen darauf, entsteht kein zweiter.",
        inputSchema: z.object({
          items: z
            .array(
              newItemSchema.extend({
                name: newItemSchema.shape.name.describe("Artikel mit Menge, zum Beispiel: 2 Liter Milch"),
                topic: newItemSchema.shape.topic.describe(
                  "Laden oder Thema, nur wenn ausdrücklich genannt. Sonst weglassen, die Liste ordnet selbst zu.",
                ),
                note: newItemSchema.shape.note.describe("Hinweis, zum Beispiel wofür"),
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
        const { data, error } = await database(context).rpc("add_items", {
          p_items: toDatabaseItems(items),
          p_source: "assistent",
        });
        if (error) return failure("Eintragen", error);
        return reply(
          `Steht auf der Liste: ${(data as Item[]).map((i) => `${i.name} (${i.topic})`).join(", ")}`,
        );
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
    serverInfo: { name: "einkaufsliste", version: "0.1.0" },
    instructions: "Gemeinsame Einkaufsliste eines Haushalts. Antworte kurz und auf Deutsch.",
  },
);

const secured = (request: Request) =>
  withMcpAuth(handler, verifyToken, {
    required: true,
    resourceUrl: env.appUrl,
    resourceMetadataPath: "/.well-known/oauth-protected-resource/api/mcp",
  })(request);

export { secured as DELETE, secured as GET, secured as POST };
