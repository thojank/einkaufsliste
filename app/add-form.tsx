"use client";
import { type ClipboardEvent, type FormEvent, type KeyboardEvent, useId, useMemo, useRef, useState, useTransition } from "react";
import type { Suggestion } from "@/lib/catalog";
import { isListIntro } from "@/lib/spoken";
import { currentPart, type Product, suggest } from "@/lib/suggest";
import { addItems } from "./actions";
import { Banner, Button, Field, Input, Textarea } from "./vianne";

export function AddForm({ products }: { products: Product[] }) {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [active, setActive] = useState(-1);
  // Mehrere Zeilen: nach „mehrere Sachen auf die Liste“, beim Einfügen einer Liste oder über den Knopf.
  const [bulk, setBulk] = useState(false);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const found = useMemo(() => suggest(text, products), [text, products]);
  const suggestions = closed ? [] : found;

  function change(value: string) {
    setText(value);
    setActive(-1);
    setClosed(false);
    setError(undefined);
  }

  function submit(value: string) {
    if (!value.trim()) return;
    if (isListIntro(value)) return openBulk("");
    change("");
    setBulk(false);
    input.current?.focus();
    startTransition(async () => {
      let problem: string | undefined;
      try {
        problem = (await addItems(value)).error;
      } catch {
        problem = "Keine Verbindung. Es wurde nichts eingetragen.";
      }
      if (!problem) return;
      setError(problem);
      // Nichts Getipptes verlieren, aber auch nichts Neues überschreiben.
      setText((now) => now || value);
      setBulk(value.includes("\n"));
    });
  }

  function openBulk(value: string) {
    change(value);
    setBulk(true);
  }

  function onPaste(event: ClipboardEvent) {
    const pasted = event.clipboardData.getData("text").trim();
    if (!pasted.includes("\n")) return;
    event.preventDefault();
    openBulk([text.trim(), pasted].filter(Boolean).join("\n"));
  }

  // Ein einzelner Artikel kommt sofort auf die Liste. Bei „Milch, See“ wird nur
  // der letzte Teil ergänzt, damit man weiterschreiben kann.
  function choose({ name }: Suggestion) {
    const { before } = currentPart(text);
    if (!before) return submit(name);
    change(`${before}${name}, `);
    input.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || suggestions.length === 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const count = suggestions.length + 1;
      setActive((now) => ((now + 1 + step + count) % count) - 1);
    } else if (event.key === "Escape") {
      setClosed(true);
      setActive(-1);
    } else if (event.key === "Enter" && suggestions[active]) {
      event.preventDefault();
      choose(suggestions[active]);
    }
  }

  if (bulk) {
    return (
      <div className="add">
        <form
          className="bulk"
          noValidate
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            submit(text);
          }}
        >
          <Field label="Mehrere Artikel" help="Jede Zeile wird ein Artikel.">
            <Textarea autoFocus rows={6} value={text} onChange={(event) => change(event.target.value)} />
          </Field>
          <div className="actions">
            <Button type="submit" disabled={pending || !text.trim()}>Alle eintragen</Button>
            <Button variant="secondary" onClick={() => { change(""); setBulk(false); }}>Abbrechen</Button>
          </div>
        </form>
        {error && <Banner kind="error" title={error} live />}
      </div>
    );
  }

  return (
    <div className="add">
      <form
        noValidate
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          submit(text);
        }}
      >
        <Field label="Neue Artikel">
          <Input
            ref={input}
            value={text}
            onChange={(event) => change(event.target.value)}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={suggestions.length > 0}
            aria-controls={listId}
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            placeholder="Milch, Brot und Spachtel"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={1000}
          />
        </Field>
        <Button type="submit" disabled={pending || !text.trim()}>Eintragen</Button>
      </form>
      <div><Button variant="link" size="small" onClick={() => openBulk(text)}>Mehrere auf einmal</Button></div>
      {/* Die Combobox von Vianne wählt nur aus. Hier zählt auch freier Text mit mehreren Artikeln. */}
      <ul id={listId} role="listbox" aria-label="Vorschläge" className="suggestions" hidden={suggestions.length === 0}>
        {suggestions.map((suggestion, index) => (
          <li
            key={suggestion.name}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            // Hält die Tastatur offen, der Tipp selbst kommt als Klick an.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(suggestion)}
          >
            <span>{suggestion.name}</span>
            <small>{suggestion.topic}</small>
          </li>
        ))}
      </ul>
      {error && <Banner kind="error" title={error} live />}
    </div>
  );
}
