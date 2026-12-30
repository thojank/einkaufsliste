import "server-only";
import type { AuthInfo } from "@modelcontextprotocol/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "./env";

let keys: ReturnType<typeof createRemoteJWKSet> | undefined;

/** Prüft das Token, das Supabase nach der Zustimmung ausgestellt hat. */
export async function verifyToken(_: Request, token?: string): Promise<AuthInfo | undefined> {
  if (!token) return undefined;
  const issuer = `${env.supabaseUrl}/auth/v1`;
  keys ??= createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
  try {
    const { payload } = await jwtVerify(token, keys, { issuer, audience: "authenticated" });
    // Nur Tokens, die über die Zustimmungsseite entstanden sind, tragen eine client_id.
    if (!payload.sub || typeof payload.client_id !== "string") return undefined;
    return { token, clientId: payload.client_id, scopes: [], expiresAt: payload.exp };
  } catch {
    return undefined;
  }
}
