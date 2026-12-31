"use client";
import { type ClipboardEvent, useState } from "react";
import { type Item, MAX_NOTE, MAX_PHOTOS } from "@/lib/items";
import { photoUrl } from "@/lib/photos";
import { addPhoto, type FormState, removePhoto, setNote } from "./actions";
import { shrink } from "./shrink";
import { Banner, Button, Field, FileUpload, Sheet, Textarea } from "./vianne";

const OFFLINE = "Keine Verbindung. Es wurde nichts geändert.";

/** Text und Fotos zu einem Artikel. Schließen speichert den Text. */
export function ItemDetails({ item, onClose }: { item: Item; onClose: () => void }) {
  const [note, change] = useState(item.note ?? "");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(0);
  const [asked, setAsked] = useState<string>();
  // Das Panel setzt den Fokus auf das erste Ziel. Am Handy soll dabei nicht gleich die Tastatur aufgehen.
  const [touch] = useState(() => matchMedia("(pointer: coarse)").matches);

  async function attempt(action: () => Promise<FormState>) {
    let problem: string | undefined;
    try {
      problem = (await action()).error;
    } catch {
      problem = OFFLINE;
    }
    if (problem) setError(problem);
    return !problem;
  }

  async function close() {
    if (saving) return;
    if (note.trim() === (item.note ?? "")) return onClose();
    setSaving(true);
    setError(undefined);
    const saved = await attempt(() => setNote(item.id, note));
    setSaving(false);
    if (saved) onClose();
  }

  async function upload(files: File[]) {
    setError(undefined);
    const images = files.filter((file) => file.type.startsWith("image/") || /\.hei[cf]$/i.test(file.name));
    if (images.length < files.length) setError("Hier passen nur Bilder.");
    const free = MAX_PHOTOS - item.photos.length - loading;
    if (images.length > free) setError(`Mehr als ${MAX_PHOTOS} Fotos je Artikel gehen nicht.`);
    const chosen = images.slice(0, Math.max(free, 0));
    setLoading((count) => count + chosen.length);
    for (const file of chosen) {
      const photo = await shrink(file).catch(() => undefined);
      if (photo) {
        const form = new FormData();
        form.set("photo", photo, "foto.jpg");
        await attempt(() => addPhoto(item.id, form));
      } else {
        setError(`„${file.name}“ lässt sich nicht als Bild öffnen.`);
      }
      setLoading((count) => count - 1);
    }
  }

  function paste(event: ClipboardEvent) {
    const files = [...event.clipboardData.files];
    if (files.length === 0) return;
    event.preventDefault();
    void upload(files);
  }

  async function remove(path: string) {
    if (asked !== path) return setAsked(path);
    setAsked(undefined);
    setError(undefined);
    await attempt(() => removePhoto(item.id, path));
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && void close()}
      title={item.name}
      titleKind="inhalt"
      side="auto"
      footer={<Button onClick={close} disabled={saving || loading > 0}>{saving ? "Speichert …" : "Fertig"}</Button>}
    >
      <div className="stack details" role="group" aria-label="Details und Fotos" tabIndex={touch ? 0 : undefined} onPaste={paste}>
        {error && <Banner kind="error" title={error} live />}
        <Field label="Details" help="Zum Beispiel Sorte, Menge oder Marke.">
          <Textarea value={note} maxLength={MAX_NOTE} onChange={(event) => change(event.target.value)} />
        </Field>
        <FileUpload
          label="Fotos oder Screenshots hinzufügen"
          hint="Aus der Mediathek, mit der Kamera oder aus der Zwischenablage eingefügt"
          accept="image/*"
          onFiles={upload}
        />
        {loading > 0 && <p className="help" role="status">{loading === 1 ? "Ein Foto lädt …" : `${loading} Fotos laden …`}</p>}
        {item.photos.length > 0 && (
          <ul className="photos" aria-label="Fotos">
            {item.photos.map((path, index) => (
              <li key={path}>
                <img src={photoUrl(path)} alt={`Foto ${index + 1} zu ${item.name}`} />
                <Button variant="secondary" size="small" onClick={() => remove(path)} aria-label={`Foto ${index + 1} ${asked === path ? "wirklich entfernen" : "entfernen"}`}>
                  {asked === path ? "Wirklich entfernen?" : "Entfernen"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  );
}
