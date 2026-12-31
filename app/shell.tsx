"use client";
import { Header, MenuItem, PageContent, Signet, SkipLink, TopNav, UserMenu } from "@thojank/rausch-vianne-react";
import { usePathname, useRouter } from "next/navigation";
import { type MouseEvent, type ReactNode, startTransition } from "react";
import { signOut } from "./actions";

const PAGES = [
  { label: "Liste", href: "/", iconName: "list" },
  { label: "Artikel", href: "/artikel", iconName: "package" },
  { label: "Einstellungen", href: "/einstellungen", iconName: "settings" },
] as const;

/** „vorname.nachname@…“ wird zu „Vorname Nachname“. */
const nameOf = (email: string) =>
  email
    .split("@")[0]!
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join(" ");

/** Rahmen aller Seiten nach der Anmeldung: Kopfleiste, auf dem Handy mit Schublade. */
export function Shell({ email, children }: { email: string; children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const items = PAGES.map((page) => ({ ...page, current: page.href === path }));

  // Die Kopfleiste von Vianne setzt einfache Links. So wechselt die Seite ohne neues Laden.
  function navigate(event: MouseEvent) {
    const link = (event.target as Element).closest("a");
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    const page = PAGES.find(({ href }) => href === link?.getAttribute("href"));
    if (!page || !plain) return;
    event.preventDefault();
    router.push(page.href);
  }

  return (
    <>
      <SkipLink href="#inhalt" />
      <div onClick={navigate}>
        <Header
          theme="dunkel"
          name="Einkaufsliste"
          logo={<Signet />}
          drawer={<TopNav layout="liste" items={items} />}
          user={
            <UserMenu name={nameOf(email)} onSignOut={() => startTransition(() => signOut())}>
              <MenuItem iconName="settings" onSelect={() => router.push("/einstellungen")}>Einstellungen</MenuItem>
            </UserMenu>
          }
        >
          <TopNav items={items} />
        </Header>
      </div>
      <main id="inhalt" tabIndex={-1}>
        <PageContent width="formular">{children}</PageContent>
      </main>
    </>
  );
}
