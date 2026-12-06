"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Footer from "@/components/layout/Footer";
import WishlistButton from "@/components/hotels/WishlistButton";

function currency(m) { if (!m || !Number.isFinite(m.amount) || !m.currency) return ""; try { return new Intl.NumberFormat(undefined,{style:"currency",currency:m.currency,maximumFractionDigits:2}).format(m.amount); } catch { return `${m.currency} ${m.amount}`; } }

export default function HotelDetailPage() {
  const { id } = useParams(); const router = useRouter();
  const [hotel,setHotel]=useState(null); const [offers,setOffers]=useState([]); const [loading,setLoading]=useState(true); const [rateLoading,setRateLoading]=useState(false); const [error,setError]=useState(""); const [rateError,setRateError]=useState(""); const [imageIndex,setImageIndex]=useState(0); const [selected,setSelected]=useState(null); const [stay,setStay]=useState(null);

  // Read the user-selected stay parameters from the URL after hydration.
  useEffect(()=>{
    const p=new URLSearchParams(window.location.search); const checkIn=p.get("checkIn")||""; const checkOut=p.get("checkOut")||""; const adults=Math.max(1,Number(p.get("adults"))||2); const count=Math.min(4,Math.max(1,Number(p.get("roomCount"))||1));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStay({checkIn,checkOut,rooms:Array.from({length:count},(_,i)=>({adults:Math.max(1,Math.floor(adults/count)+(i<adults%count?1:0)),children:[]})),nationality:"IN"});
  },[]);

  const loadHotel=useCallback(async()=>{
    if(!id)return; setLoading(true);setError("");
    try{const res=await fetch(`/api/hotels/${encodeURIComponent(id)}`,{cache:"no-store"});const json=await res.json();if(!res.ok||!json.success)throw new Error(json.error?.message||"Property details are unavailable.");setHotel(json.data?.hotel||null);}
    catch(e){setError(e.message||"We couldn’t load this property.");}finally{setLoading(false);}
  },[id]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(()=>{loadHotel();},[loadHotel]);

  const loadRates=useCallback(async()=>{
    if(!id||!stay?.checkIn||!stay?.checkOut||stay.checkOut<=stay.checkIn)return;
    setRateLoading(true);setRateError("");
    try{const res=await fetch(`/api/hotels/${encodeURIComponent(id)}/rates`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(stay)});const json=await res.json();if(!res.ok||!json.success)throw new Error(json.error?.message||"Rates are unavailable.");setOffers(json.data?.offers||[]);setSelected(null);}
    catch(e){setRateError(e.message||"We couldn’t check rates.");}finally{setRateLoading(false);}
  },[id,stay]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(()=>{loadRates();},[loadRates]);

  const continueBooking=()=>{if(!selected)return;const params=new URLSearchParams({hotelId:hotel.hotelId,offerToken:selected.offerToken,checkIn:stay.checkIn,checkOut:stay.checkOut,adults:String(stay.rooms.reduce((n,r)=>n+r.adults,0)),rooms:String(stay.rooms.length),room:selected.name||"Selected room",price:String(selected.price?.supplierTotal?.amount??""),currency:selected.price?.supplierTotal?.currency||"INR"});router.push(`/checkout?${params.toString()}`);};
  if(loading)return <main className="mx-auto min-h-[70vh] w-full max-w-7xl px-5 py-12 md:px-8"><div className="h-8 w-1/2 animate-pulse rounded bg-surface-sand"/><div className="mt-6 aspect-[16/7] animate-pulse rounded-2xl bg-surface-sand"/><p className="mt-5 text-sm text-text-secondary">Loading property details…</p></main>;
  if(error||!hotel)return <main className="mx-auto min-h-[70vh] max-w-3xl px-5 py-16 text-center"><h1 className="font-serif text-3xl text-on-surface">This stay isn’t available right now</h1><p role="alert" className="mt-3 text-sm text-text-secondary">{error||"Property not found."}</p><Link href="/hotels" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white">Back to stays</Link></main>;

  const photos=hotel.images?.map((x)=>x.urlHd||x.url).filter(Boolean)||[]; if(!photos.length&&hotel.mainPhoto)photos.push(hotel.mainPhoto);
  return <div className="flex flex-col"><main className="mx-auto w-full max-w-7xl px-5 pb-20 pt-6 md:px-8">
    <Link href="/hotels" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary"><span aria-hidden="true">←</span>Back to stays</Link>
    <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-xs text-text-secondary">{[hotel.city,hotel.country].filter(Boolean).join(", ")}</p><h1 className="mt-1 font-serif text-3xl font-medium text-on-surface md:text-4xl">{hotel.name}</h1>{hotel.address&&<p className="mt-2 flex items-center gap-1 text-sm text-text-secondary"><span className="material-symbols-outlined text-[18px]">location_on</span>{hotel.address}</p>}</div><div className="flex items-center gap-2">{Number.isFinite(hotel.rating)&&<span className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white">{hotel.rating} guest rating</span>}{Number.isFinite(hotel.stars)&&<span className="rounded-lg bg-surface-sand px-3 py-2 text-sm font-semibold text-on-surface">{hotel.stars} stars</span>}<WishlistButton hotelId={hotel.hotelId}/></div></div>
    <section aria-label="Property photos" className="mt-6 grid gap-2 overflow-hidden rounded-2xl md:grid-cols-[1.4fr_1fr]"><div className="relative aspect-[4/3] bg-surface-sand md:aspect-[16/10]">{photos.length>0?<img src={photos[imageIndex]} alt={hotel.name} className="h-full w-full object-cover"/>:<div className="flex h-full items-center justify-center text-text-secondary">Photos unavailable</div>}{photos.length>1&&<div className="absolute inset-x-3 bottom-3 flex justify-between"><button type="button" aria-label="Previous photo" onClick={()=>setImageIndex((imageIndex+photos.length-1)%photos.length)} className="h-11 w-11 rounded-full bg-white/95 text-on-surface">‹</button><span className="rounded-full bg-black/65 px-3 py-2 text-xs text-white">{imageIndex+1} of {photos.length}</span><button type="button" aria-label="Next photo" onClick={()=>setImageIndex((imageIndex+1)%photos.length)} className="h-11 w-11 rounded-full bg-white/95 text-on-surface">›</button></div>}</div><div className="hidden grid-cols-2 grid-rows-2 gap-2 md:grid">{photos.slice(1,5).map((photo,i)=><button key={photo} type="button" onClick={()=>setImageIndex(i+1)} className="overflow-hidden bg-surface-sand"><img src={photo} alt={`${hotel.name} view ${i+2}`} loading="lazy" className="h-full w-full object-cover transition-transform hover:scale-105"/></button>)}</div></section>
    <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_370px]">
      <div><section><h2 className="font-serif text-2xl text-on-surface">About this stay</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-text-secondary">{hotel.description||"A full description has not been provided for this property."}</p></section>
        {!!hotel.facilities?.length&&<section className="mt-8"><h2 className="font-serif text-2xl text-on-surface">Amenities</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{hotel.facilities.map((f)=><li key={f.id||f.name} className="flex items-center gap-2 text-sm text-on-surface"><span className="material-symbols-outlined text-[18px] text-primary">check</span>{f.name}</li>)}</ul></section>}
        <section className="mt-10"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-serif text-2xl text-on-surface">Available rates</h2><p className="mt-1 text-sm text-text-secondary">Rates are checked for your selected dates.</p></div>{!stay?.checkIn&&<Link href="/" className="text-sm font-semibold text-primary">Add dates to search</Link>}</div>
          {rateLoading&&<p className="mt-5 rounded-xl bg-white p-5 text-sm text-text-secondary">Checking current rates…</p>}
          {rateError&&<div role="alert" className="mt-5 rounded-xl border border-red-200 bg-white p-5"><p className="text-sm text-red-800">{rateError}</p><button type="button" onClick={loadRates} className="mt-3 min-h-10 rounded-full bg-primary px-4 text-sm font-semibold text-white">Try again</button></div>}
          {!rateLoading&&!rateError&&stay?.checkIn&&offers.length===0&&<p className="mt-5 rounded-xl border border-border-muted bg-white p-5 text-sm text-text-secondary">No rates were returned for these dates. Try different dates.</p>}
          {offers.map((offer)=>{const price=currency(offer.price?.supplierTotal);const refundable=offer.refundable===true;return <article key={offer.offerId} className={`mt-4 rounded-2xl border bg-white p-5 ${selected?.offerToken===offer.offerToken?"border-primary ring-2 ring-primary/15":"border-border-muted"}`}><div className="flex flex-wrap justify-between gap-4"><div><h3 className="font-serif text-xl text-on-surface">{offer.name||"Available room rate"}</h3><p className="mt-1 text-sm text-text-secondary">{offer.rooms?.length||1} room{offer.rooms?.length===1?"":"s"}{offer.rooms?.[0]?.boardName?` · ${offer.rooms[0].boardName}`:""}</p></div><div className="text-right"><p className="text-xl font-semibold tabular-nums">{price}</p><p className="text-xs text-text-secondary">Supplier rate total</p></div></div><div className={`mt-4 rounded-lg px-3 py-2 text-sm ${refundable?"bg-badge-green-subtle text-secondary":"bg-badge-amber-subtle text-on-surface"}`}>{refundable?"Refundable rate":offer.refundable===false?"Non-refundable rate":"Cancellation terms not provided"}</div>{offer.price?.taxesPayableAtHotel&&<p className="mt-2 text-xs text-text-secondary">Additional taxes payable at property: {currency(offer.price.taxesPayableAtHotel)}</p>}<button type="button" onClick={()=>setSelected(offer)} className={`mt-4 min-h-11 rounded-full px-5 text-sm font-semibold ${selected?.offerToken===offer.offerToken?"bg-primary-subtle text-primary":"bg-surface-sand text-on-surface hover:bg-surface-oyster"}`}>{selected?.offerToken===offer.offerToken?"Selected":"Choose this rate"}</button></article>;})}
        </section>
        {hotel.importantInformation&&<section className="mt-8 rounded-2xl bg-surface-sand p-5"><h2 className="font-serif text-xl text-on-surface">Important information</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-text-secondary">{hotel.importantInformation}</p></section>}
      </div>
      <aside className="hidden lg:block"><div className="sticky top-24 rounded-2xl border border-border-muted bg-white p-6 shadow-sm"><h2 className="font-serif text-xl text-on-surface">Your stay</h2><p className="mt-3 text-sm text-text-secondary">{stay?.checkIn?`${stay.checkIn} – ${stay.checkOut}`:"Choose travel dates to see available rates."}</p><p className="mt-1 text-sm text-text-secondary">{stay?.rooms?.reduce((n,r)=>n+r.adults,0)||2} guests · {stay?.rooms?.length||1} room</p>{selected&&<><div className="my-4 border-t border-border-muted"/><div className="flex justify-between gap-2 text-sm"><span className="text-text-secondary">Selected rate</span><span className="text-right font-medium">{selected.name||"Room rate"}</span></div><p className="mt-3 text-xl font-semibold">{currency(selected.price?.supplierTotal)}</p><p className="text-xs text-text-secondary">Supplier rate total; final payable amount is confirmed during booking.</p></>}<button disabled={!selected} onClick={continueBooking} className="mt-5 min-h-12 w-full rounded-full bg-primary text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">Continue</button></div></aside>
    </div>
    {selected&&<div className="fixed inset-x-0 bottom-0 z-40 border-t border-border-muted bg-white p-4 shadow-xl lg:hidden"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4"><div className="min-w-0"><p className="truncate text-xs text-text-secondary">{selected.name||"Selected rate"}</p><p className="font-semibold">{currency(selected.price?.supplierTotal)} <span className="text-[11px] font-normal text-text-secondary">supplier total</span></p></div><button onClick={continueBooking} className="min-h-12 shrink-0 rounded-full bg-primary px-6 text-sm font-semibold text-white">Continue</button></div></div>}
    </main><Footer/></div>;
}
