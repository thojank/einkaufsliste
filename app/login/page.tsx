import { safeReturnTo } from "@/lib/return-to";
import { LoginForm } from "./login-form";

export default async function Page({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1>Einkaufsliste</h1>
      <LoginForm returnTo={safeReturnTo((await searchParams).weiter)} />
    </>
  );
}
