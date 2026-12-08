"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

async function requestUsers(page) {
  const response = await fetch(`/api/admin/users?page=${page}`, { credentials: "same-origin", cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) throw new Error(payload?.error?.message || "Could not load users.");
  return payload.data;
}

export default function AdminUsersPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const load = useCallback(async (requestedPage = page) => {
    setState("loading");
    setError("");
    try { setData(await requestUsers(requestedPage)); setState("ready"); }
    catch (cause) { setError(cause.message); setState("error"); }
  }, [page]);
  useEffect(() => {
    let active = true;
    requestUsers(page)
      .then((result) => { if (active) { setData(result); setState("ready"); setError(""); } })
      .catch((cause) => { if (active) { setError(cause.message); setState("error"); } });
    return () => { active = false; };
  }, [page]);
  const pageCount = Math.max(1, Math.ceil((data?.pagination.total ?? 0) / (data?.pagination.limit ?? 25)));

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 md:py-12">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Administration</p><h1 className="mt-2 font-serif text-3xl font-semibold text-on-surface sm:text-4xl">Customers</h1><p className="mt-2 text-sm text-text-secondary">Read-only customer profile details and booking history.</p></div><button type="button" onClick={() => load(page)} className="rounded-xl border border-border-muted/60 bg-surface-card px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-sand">Refresh</button></header>
      {state === "loading" && <p role="status" className="rounded-2xl bg-surface-card p-6 text-sm text-text-secondary">Loading users…</p>}
      {state === "error" && <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"><p role="alert">{error}</p><button type="button" onClick={() => load(page)} className="mt-3 font-semibold underline">Try again</button></div>}
      {state === "ready" && data?.users.length === 0 && <div className="rounded-2xl border border-dashed border-border-muted bg-surface-card p-8 text-center text-sm text-text-secondary">No users were found.</div>}
      {state === "ready" && data?.users.length > 0 && <section className="overflow-hidden rounded-2xl border border-border-muted/60 bg-surface-card shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-surface-sand/60 text-xs uppercase text-text-secondary"><tr><th className="px-5 py-3">Name</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Joined</th><th className="px-5 py-3">Profile</th></tr></thead><tbody>{data.users.map((user) => <tr key={user.id} className="border-t border-border-muted/50"><td className="px-5 py-4 font-medium text-on-surface">{user.fullName}</td><td className="px-5 py-4 text-text-secondary">{user.email}</td><td className="px-5 py-4 text-text-secondary">{user.createdAt ? new Date(user.createdAt).toLocaleDateString("en-IN") : "—"}</td><td className="px-5 py-4"><Link className="font-semibold text-primary hover:underline" href={`/admin/users/${encodeURIComponent(user.id)}`}>View customer</Link></td></tr>)}</tbody></table></div><footer className="flex items-center justify-between border-t border-border-muted/50 px-5 py-3 text-sm"><span className="text-text-secondary">{data.pagination.total} customers · Page {page} of {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page <= 1 || state === "loading"} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-border-muted px-3 py-1.5 disabled:opacity-50">Previous</button><button type="button" disabled={page >= pageCount || state === "loading"} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-border-muted px-3 py-1.5 disabled:opacity-50">Next</button></div></footer></section>}
    </main>
  );
}
