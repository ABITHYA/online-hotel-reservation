"use client";

import { useCallback, useEffect, useState } from "react";
import AdminHotelsTable from "@/components/admin/AdminHotelsTable";

async function requestHotels(page) {
  const response = await fetch(`/api/admin/hotels?page=${page}`, {
    credentials: "same-origin",
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.error?.message || "Could not load hotels.");
  }
  return payload.data;
}

export default function AdminHotelCatalog() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");

  const load = useCallback(async (requestedPage = page) => {
    setState("loading");
    setError("");
    try {
      setData(await requestHotels(requestedPage));
      setState("ready");
    } catch (cause) {
      setError(cause.message || "Could not load hotels.");
      setState("error");
    }
  }, [page]);

  useEffect(() => {
    let active = true;
    requestHotels(page)
      .then((result) => {
        if (active) {
          setData(result);
          setState("ready");
          setError("");
        }
      })
      .catch((cause) => {
        if (active) {
          setError(cause.message || "Could not load hotels.");
          setState("error");
        }
      });
    return () => { active = false; };
  }, [page]);

  const pageCount = Math.max(1, Math.ceil((data?.pagination.total ?? 0) / (data?.pagination.limit ?? 25)));

  return <section aria-label="Hotel catalog">
    {state === "loading" && <p role="status" className="rounded-xl border border-[#e5e0d8] bg-white p-4 text-sm text-[#706a63]">Loading hotels…</p>}
    {state === "error" && <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><p role="alert">{error}</p><button type="button" onClick={() => load(page)} className="mt-3 font-semibold underline">Try again</button></div>}
    {state === "ready" && data && <>
      <AdminHotelsTable rows={data.hotels} />
      {data.pagination.total > 0 && <footer className="mt-5 flex items-center justify-between text-sm text-[#706a63]"><span>{data.pagination.total} hotels · Page {page} of {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page <= 1 || state === "loading"} onClick={() => { setState("loading"); setPage((value) => value - 1); }} className="rounded-lg border border-[#ded8cf] bg-white px-3 py-1.5 disabled:opacity-50">Previous</button><button type="button" disabled={page >= pageCount || state === "loading"} onClick={() => { setState("loading"); setPage((value) => value + 1); }} className="rounded-lg border border-[#ded8cf] bg-white px-3 py-1.5 disabled:opacity-50">Next</button></div></footer>}
    </>}
  </section>;
}
