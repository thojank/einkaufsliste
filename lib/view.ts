/** Was die Liste zeigt. Gilt je Gerät und steht im Cookie, damit schon die erste Ausgabe stimmt. */
export const VIEW_PARTS = ["preise", "details"] as const;
export type ViewPart = (typeof VIEW_PARTS)[number];
export type View = Record<ViewPart, boolean>;

/** Ohne Cookie ist alles an. */
export function readView(get: (name: string) => string | undefined): View {
  return { preise: get("preise") !== "aus", details: get("details") !== "aus" };
}
