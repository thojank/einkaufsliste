// Braucht ein laufendes lokales Supabase und die App auf NEXT_PUBLIC_APP_URL,
// siehe docs/einrichten.md. Legt nur im lokalen Supabase Testkonten an.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

const APP = process.env.NEXT_PUBLIC_APP_URL!;
const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY!;
const DB = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(SUPABASE)) throw new Error("Nur lokal ausführen");

const run = randomUUID().slice(0, 8);
const password = randomUUID();
const options = { auth: { persistSession: false } };
const sql = (query: string) => execFileSync("psql", [DB, "-Atc", query], { encoding: "utf8" }).trim();

async function person(name: string): Promise<SupabaseClient> {
  const email = `${name}-${run}@example.org`;
  const admin = createClient(SUPABASE, SECRET_KEY, options);
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const client = createClient(SUPABASE, PUBLIC_KEY, options);
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  return client;
}

let anna: SupabaseClient, ben: SupabaseClient, fremd: SupabaseClient, key: string;

const device = (init: { key?: string; body?: unknown }) =>
  fetch(`${APP}/api/items`, {
    method: init.body === undefined ? "GET" : "POST",
    headers: { authorization: `Bearer ${init.key ?? key}`, "content-type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
const names = async (client: SupabaseClient) =>
  (await client.from("items").select("name").is("done_at", null)).data!.map((i) => i.name).sort();

beforeAll(async () => {
  [anna, ben, fremd] = await Promise.all([person("anna"), person("ben"), person("fremd")]);
  sql(`select private.setup_household('A', array['anna-${run}@example.org','ben-${run}@example.org'])`);
  sql(`select private.setup_household('B', array['fremd-${run}@example.org'])`);
  const created = await anna.rpc("create_device_key", { p_label: "Test" });
  if (created.error) throw created.error;
  key = created.data;
});

describe("Geräte", () => {
  it("trägt gesprochenen Text ein, für beide sichtbar, für Fremde nicht", async () => {
    const response = await device({ body: { text: "Milch und Fertigspachtel", source: "siri" } });
    expect(response.status).toBe(200);
    expect((await response.json()).items).toMatchObject([
      { name: "Milch", topic: "Supermarkt" }, { name: "Fertigspachtel", topic: "Baumarkt" },
    ]);
    expect(await names(anna)).toEqual(["Fertigspachtel", "Milch"]);
    expect(await names(ben)).toEqual(["Fertigspachtel", "Milch"]);
    expect(await names(fremd)).toEqual([]);
  });

  it("legt nichts doppelt an und merkt sich das Thema", async () => {
    await device({ body: { items: ["Hundefutter"] } });
    await device({ body: { items: ["hundefutter"] } });
    expect((await names(anna)).filter((n) => /hundefutter/i.test(n))).toHaveLength(1);
    await ben.from("items").update({ topic: "Tierladen", done_at: new Date().toISOString() }).eq("name", "Hundefutter");
    const again = await (await device({ body: { items: ["Hundefutter"] } })).json();
    expect(again.items[0].topic).toBe("Tierladen");
  });

  it("lernt Artikel ohne Menge und kennt andere Schreibweisen", async () => {
    await device({ body: { items: ["Butter 3x"] } });
    await ben.from("items").update({ topic: "Denns" }).eq("name", "Butter 3x");
    sql(`update products set aliases = '{mantequilla}' where name = 'Butter' and household_id =
      (select household_id from items where name = 'Butter 3x' order by created_at desc limit 1)`);
    const again = await (await device({ body: { items: ["2 Stück Butter", "Mantequilla"] } })).json();
    expect(again.items).toMatchObject([
      { name: "2 Stück Butter", topic: "Denns" }, { name: "Butter", topic: "Denns" },
    ]);
    const { data } = await anna.from("products").select("name, uses").ilike("name", "%butter%");
    expect(data).toEqual([{ name: "Butter", uses: 3 }]);
    expect((await fremd.from("products").select("name")).data).toEqual([]);
    expect((await anna.from("products").update({ uses: 9 }).eq("name", "Butter")).error?.code).toBe("42501");
  });

  it("nimmt bei eigenen Themen nur diese an", async () => {
    sql(`insert into topics select household_id, 'Markt', 1 from household_members m
      join auth.users u on u.id = m.user_id where u.email = 'fremd-${run}@example.org'`);
    const own = (await fremd.rpc("add_items", {
      p_items: [{ name: "Quitten", topic: "markt" }, { name: "Quark", topic: "Mond", guess: "Supermarkt" }],
    })).data;
    expect(own).toMatchObject([{ topic: "Markt" }, { topic: "Supermarkt" }]);
  });

  it("weist falsche und gesperrte Schlüssel ab", async () => {
    expect((await device({ key: "quatsch", body: { text: "x" } })).status).toBe(401);
    expect((await device({ key: `ekl_${"0".repeat(64)}`, body: { text: "x" } })).status).toBe(401);
    expect((await device({ body: { text: "" } })).status).toBe(400);
    const second = (await anna.rpc("create_device_key", { p_label: "Weg" })).data as string;
    expect((await device({ key: second })).status).toBe(200);
    const { data } = await anna.from("device_keys").select("id").eq("label", "Weg").single();
    await fremd.rpc("revoke_device_key", { p_id: data!.id });
    expect((await device({ key: second })).status).toBe(200);
    await anna.rpc("revoke_device_key", { p_id: data!.id });
    expect((await device({ key: second })).status).toBe(401);
  });
});

describe("Rechte in der Datenbank", () => {
  it("lässt Fremde und Unangemeldete nicht heran", async () => {
    const nobody = createClient(SUPABASE, PUBLIC_KEY, options);
    expect((await nobody.from("items").select("*")).error?.code).toBe("42501");
    expect((await nobody.rpc("add_items", { p_items: [{ name: "x" }] })).error).toBeTruthy();
    expect((await nobody.auth.signUp({ email: `neu-${run}@example.org`, password })).error).toBeTruthy();
    const changed = await fremd.from("items").update({ name: "gekapert" }).eq("name", "Milch").select();
    expect(changed.data).toEqual([]);
    expect((await fremd.from("device_keys").select("id")).data).toEqual([]);
  });

  it("verbietet Löschen, direktes Anlegen und den Blick auf Schlüssel-Hashes", async () => {
    expect((await anna.from("items").delete().eq("name", "Milch")).error?.code).toBe("42501");
    expect((await anna.from("items").insert({ name: "x", topic: "y" })).error?.code).toBe("42501");
    expect((await anna.from("device_keys").select("key_hash")).error?.code).toBe("42501");
  });
});

describe("Claude, ChatGPT und Grok", () => {
  let token: string;
  let requestId = 0;

  async function mcp(method: string, params: object, bearer = token) {
    const response = await fetch(`${APP}/api/mcp`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${bearer}`,
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": "2025-06-18",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: ++requestId, method, params }),
    });
    const text = await response.text();
    if (!response.ok) return { status: response.status };
    const line = text.split("\n").find((l) => l.startsWith("data: "));
    return JSON.parse(line ? line.slice(6) : text);
  }
  const call = async (name: string, args: object) =>
    (await mcp("tools/call", { name, arguments: args })).result.content[0].text as string;

  it("führt vom 401 bis zum Token durch die Zustimmung", async () => {
    const refused = await fetch(`${APP}/api/mcp`, { method: "POST", body: "{}" });
    expect(refused.status).toBe(401);
    const metadataUrl = /resource_metadata="([^"]+)"/.exec(refused.headers.get("www-authenticate")!)![1]!;
    const resource = await (await fetch(metadataUrl)).json();
    expect(resource.resource).toBe(`${APP}/api/mcp`);

    const issuer = new URL(resource.authorization_servers[0]);
    // Beide Adressen sind üblich. Das lokale Supabase kennt nur die zweite.
    let discovery = await fetch(`${issuer.origin}/.well-known/oauth-authorization-server${issuer.pathname}`);
    if (!discovery.ok) discovery = await fetch(`${issuer.href}/.well-known/openid-configuration`);
    const server = await discovery.json();
    const redirect = "https://claude.ai/api/mcp/auth_callback";
    const client = await (
      await fetch(server.registration_endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client_name: "Testassistent", redirect_uris: [redirect], token_endpoint_auth_method: "none",
          grant_types: ["authorization_code", "refresh_token"], response_types: ["code"],
        }),
      })
    ).json();
    expect(client.client_id).toBeTruthy();

    const verifier = randomBytes(32).toString("base64url");
    const authorize = new URL(server.authorization_endpoint);
    authorize.search = new URLSearchParams({
      response_type: "code", client_id: client.client_id, redirect_uri: redirect, state: "s",
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256", resource: resource.resource, scope: "email",
    }).toString();
    const toConsent = await fetch(authorize, { redirect: "manual" });
    const consent = new URL(toConsent.headers.get("location")!);
    expect(consent.origin + consent.pathname).toBe(`${APP}/oauth/consent`);

    const id = consent.searchParams.get("authorization_id")!;
    // Erst das Ansehen ordnet die Anfrage der angemeldeten Person zu.
    expect((await anna.auth.oauth.getAuthorizationDetails(id)).error).toBeNull();
    const approved = await anna.auth.oauth.approveAuthorization(id, { skipBrowserRedirect: true });
    const code = new URL(approved.data!.redirect_url).searchParams.get("code")!;
    const tokens = await (
      await fetch(server.token_endpoint, {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "authorization_code", code, redirect_uri: redirect,
          client_id: client.client_id, code_verifier: verifier,
        }),
      })
    ).json();
    expect(tokens.access_token).toBeTruthy();
    expect(tokens.refresh_token).toBeTruthy();
    token = tokens.access_token;
  });

  it("trägt ein, liest vor und hakt ab", async () => {
    const start = await mcp("initialize", {
      protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" },
    });
    expect(start.result.serverInfo.name).toBe("einkaufsliste");
    expect((await mcp("tools/list", {})).result.tools).toHaveLength(4);
    expect(await call("add_to_shopping_list", { items: [{ name: "Kaffee" }] })).toContain("Kaffee (Supermarkt)");
    const list = await call("show_shopping_list", {});
    const id = /Kaffee.*\[id: ([^\]]+)\]/.exec(list)![1];
    expect(await call("check_off_shopping_items", { ids: [id] })).toBe("Abgehakt: Kaffee");
    expect(await names(ben)).not.toContain("Kaffee");
  });

  it("ergänzt Details und erinnert beim nächsten Mal daran", async () => {
    const added = await call("add_to_shopping_list", { items: [{ name: "Marmelade" }, { name: "Honig" }] });
    expect(added).toContain("Marmelade (Supermarkt), ohne Details [id");
    const id = /Marmelade.*\[id: ([^\]]+)\]/.exec(added)![1];
    expect(await call("update_shopping_item", { id, note: "Erdbeere, 2 Gläser" })).toContain("Marmelade (Erdbeere, 2 Gläser)");
    expect(await call("update_shopping_item", { id, name: "honig" })).toContain("schon offen");
    expect(await call("update_shopping_item", { id, topic: "Mond" })).toContain("gibt es nicht");
    expect(await call("update_shopping_item", { id })).toContain("Es fehlt");
    await call("check_off_shopping_items", { ids: [id] });
    expect(await call("update_shopping_item", { id, note: "x" })).toContain("nicht offen");
    expect(await call("add_to_shopping_list", { items: [{ name: "Marmelade" }] })).toContain("zuletzt: Erdbeere, 2 Gläser");
  });

  it("sieht Fotos, kann aber keine hochladen oder entfernen", async () => {
    const item = (await anna.rpc("add_items", { p_items: [{ name: "Lampe" }] })).data[0];
    const path = `${item.household_id}/${randomUUID()}.jpg`;
    const image = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: "image/jpeg" });
    const photos = (client: SupabaseClient) => client.storage.from("fotos");
    expect((await photos(anna).upload(path, image)).error).toBeNull();
    expect((await anna.rpc("add_item_photo", { p_item: item.id, p_path: path })).error).toBeNull();
    expect((await ben.from("items").select("photos").eq("id", item.id).single()).data!.photos).toEqual([path]);
    expect((await photos(ben).download(path)).error).toBeNull();

    const nobody = createClient(SUPABASE, PUBLIC_KEY, options);
    const assistant = createClient(SUPABASE, PUBLIC_KEY, {
      ...options, global: { headers: { Authorization: `Bearer ${token}` } },
    });
    expect((await photos(assistant).download(path)).error).toBeNull();
    for (const client of [fremd, nobody]) expect((await photos(client).download(path)).error).toBeTruthy();
    for (const client of [fremd, nobody, assistant]) {
      expect((await photos(client).upload(`${item.household_id}/${randomUUID()}.jpg`, image)).error).toBeTruthy();
      expect((await client.rpc("add_item_photo", { p_item: item.id, p_path: path })).error).toBeTruthy();
      await photos(client).remove([path]);
    }
    expect((await fremd.rpc("add_item_photo", { p_item: item.id, p_path: `${randomUUID()}/x.jpg` })).error).toBeTruthy();
    expect((await photos(anna).download(path)).error).toBeNull();
    expect((await photos(anna).upload(`${item.household_id}/x.html`, new Blob(["x"], { type: "text/html" }))).error).toBeTruthy();
    expect(await call("show_shopping_list", {})).toMatch(/Lampe \[1 Foto in der App\]/);

    expect((await anna.rpc("remove_item_photo", { p_item: item.id, p_path: path })).error).toBeNull();
    expect((await photos(anna).remove([path])).error).toBeNull();
    expect((await photos(anna).download(path)).error).toBeTruthy();
  });

  it("darf keine Geräteschlüssel sehen oder anlegen", async () => {
    const assistant = createClient(SUPABASE, PUBLIC_KEY, {
      ...options, global: { headers: { Authorization: `Bearer ${token}` } },
    });
    expect((await assistant.rpc("create_device_key", { p_label: "x" })).error?.code).toBe("42501");
    expect((await assistant.from("device_keys").select("id")).data).toEqual([]);
  });

  it("nimmt keine fremden Tokens an", async () => {
    expect((await mcp("tools/list", {}, "quatsch")).status).toBe(401);
    const session = (await anna.auth.getSession()).data.session!.access_token;
    expect((await mcp("tools/list", {}, session)).status).toBe(401);
  });
});
