"use client";
// Das Paket kennzeichnet sich nicht selbst als Client-Code. Seiten binden Vianne deshalb nur über diese Datei ein.
export {
  Accordion, Banner, Button, CopyField, EmptyState, Field, FileUpload, Icon, IconButton, Input, List, ListItem, Logo,
  Menu, MenuItem, MenuLabel, PageContent, PageHeader, Section, Sheet, Switch, Textarea, VianneProvider,
} from "@thojank/rausch-vianne-react";
import { colorSchemeScript } from "@thojank/rausch-vianne-react";

/** Setzt das gewählte Farbschema, bevor der Browser zum ersten Mal zeichnet. */
export function ColorScheme() {
  return <script dangerouslySetInnerHTML={{ __html: colorSchemeScript() }} />;
}
