import { redirect } from "next/navigation";

// The sign-in page lives at /login; keep older /auth/login links working.
export default async function AuthLoginRedirect({ searchParams }) {
  const query = new URLSearchParams(await searchParams).toString();
  redirect(query ? `/login?${query}` : "/login");
}
