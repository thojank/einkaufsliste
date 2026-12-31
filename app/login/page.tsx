import { safeReturnTo } from "@/lib/return-to";
import { Logo, PageContent, PageHeader } from "../vianne";
import { LoginForm } from "./login-form";

export default async function Page({ searchParams }: PageProps<"/login">) {
  return (
    <main>
      <PageContent width="formular">
        <Logo className="logo" variant="wortmarke" size={32} aria-label="Einkaufsapp" />
        <PageHeader title="Einkaufsliste" description="Melde Dich an, um die gemeinsame Liste zu sehen." />
        <LoginForm returnTo={safeReturnTo((await searchParams).weiter)} />
      </PageContent>
    </main>
  );
}
