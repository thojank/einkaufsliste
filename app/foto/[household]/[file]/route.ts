import { isPhotoPath, PHOTO_BUCKET } from "@/lib/photos";
import { sessionClient } from "@/lib/supabase";

/** Liefert ein Foto aus dem privaten Speicher. Ob jemand es sehen darf, entscheidet die Datenbank. */
export async function GET(_: Request, { params }: { params: Promise<{ household: string; file: string }> }) {
  const { household, file } = await params;
  const path = `${household}/${file}`;
  if (!isPhotoPath(path)) return new Response(null, { status: 404 });
  const { data, error } = await (await sessionClient()).storage.from(PHOTO_BUCKET).download(path);
  if (error) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "content-type": "image/jpeg",
      // Jedes Foto hat seine eigene Adresse und ändert sich nie. private: nur im Browser, nicht unterwegs.
      "cache-control": "private, max-age=31536000, immutable",
    },
  });
}
