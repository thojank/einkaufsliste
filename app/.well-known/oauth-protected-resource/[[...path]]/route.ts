import { metadataCorsOptionsRequestHandler, protectedResourceHandler } from "mcp-handler";
import { env } from "@/lib/env";

// Sagt Claude, ChatGPT und Grok, wo sie sich anmelden müssen.
export const GET = (request: Request) =>
  protectedResourceHandler({
    authServerUrls: [`${env.supabaseUrl}/auth/v1`],
    resourceUrl: `${env.appUrl}/api/mcp`,
  })(request);

export const OPTIONS = metadataCorsOptionsRequestHandler();
