"use client";

import Link from "next/link";
import { Check, Loader2, LocateFixed, MapPin, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { CustomerAddress } from "@/lib/contracts";
import {
  SURAT_AREAS,
  detectCurrentLocation,
  fromArea,
  fromSavedAddress,
  setDeliveryLocation,
  useDeliveryLocation,
  type DeliveryLocation,
} from "@/lib/delivery-location";

export function LocationSheet({
  open,
  onClose,
  user,
  addresses,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  user?: { name: string; role: string } | null;
  addresses: CustomerAddress[];
  loading: boolean;
}) {
  const current = useDeliveryLocation();
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setMounted(true), []);
  useEffect(() => { if (open) { setQuery(""); setError(""); } }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const q = query.trim().toLowerCase();
  const isCustomer = user?.role === "CUSTOMER";
  const areas = useMemo(() => SURAT_AREAS.filter((a) => !q || a.name.toLowerCase().includes(q) || a.postalCode.startsWith(q)), [q]);
  const saved = useMemo(() => addresses.filter((a) => !q || `${a.label} ${a.addressLine1} ${a.addressLine2 ?? ""} ${a.postalCode}`.toLowerCase().includes(q)), [addresses, q]);

  function choose(location: DeliveryLocation) {
    setDeliveryLocation(location);
    onClose();
  }

  async function useCurrentLocation() {
    setLocating(true); setError("");
    try { choose(await detectCurrentLocation()); }
    catch (e) { setError(e instanceof Error ? e.message : "Couldn't detect your location."); }
    finally { setLocating(false); }
  }

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? <div className="fixed inset-0 z-100000 flex items-end justify-center sm:items-center">
        <motion.button aria-label="Close location picker" className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
        <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 330, damping: 34 }} className="relative flex w-full max-w-lg flex-col items-center">
          <motion.button whileTap={{ scale: .92 }} type="button" onClick={onClose} aria-label="Close" className="mb-3 grid size-10 place-items-center rounded-full bg-[#151715] text-white shadow-lg"><X size={18} /></motion.button>
          <section role="dialog" aria-modal="true" aria-label="Select your location" className="flex max-h-[78dvh] w-full flex-col rounded-t-3xl bg-white sm:rounded-3xl">
            <div className="p-5 pb-3">
              <h2 className="text-xl font-extrabold">Select your location</h2>
              <label className="mt-4 flex h-12 items-center gap-3 rounded-xl border border-[#dbe3db] bg-[#fbfdfb] px-4 focus-within:border-[#079a31]">
                <Search size={18} className="shrink-0" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search area or pincode in Surat" aria-label="Search delivery location" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
                {query ? <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button> : null}
              </label>
              <button type="button" onClick={() => void useCurrentLocation()} disabled={locating} className="mt-3 flex w-full items-center gap-3 rounded-xl bg-[#f1f7f0] px-4 py-3.5 text-left text-sm font-bold text-[#087e2c] disabled:opacity-60">
                {locating ? <Loader2 size={20} className="animate-spin" /> : <LocateFixed size={20} />}
                {locating ? "Detecting your location…" : "Use current location"}
              </button>
              {error ? <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{error}</p> : null}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
              {isCustomer ? <div className="mb-5">
                <p className="text-[11px] font-extrabold uppercase tracking-[.14em] text-[#8b938c]">Saved addresses</p>
                {loading && addresses.length === 0 ? <p className="mt-3 text-xs text-[#74736c]">Loading your addresses…</p> : null}
                {!loading && addresses.length === 0 ? <p className="mt-3 text-xs text-[#74736c]">No saved addresses yet. <Link href="/account" onClick={onClose} className="font-bold text-[#087e2c]">Add one in your account</Link></p> : null}
                <div className="mt-2 grid gap-2">
                  {saved.map((address) => {
                    const selected = current?.source === "saved" && current.addressId === address.id;
                    return <button key={address.id} type="button" onClick={() => choose(fromSavedAddress(address))} className={`flex items-start gap-3 rounded-xl border p-3 text-left ${selected ? "border-[#079a31] bg-[#f5faf3]" : "border-black/8"}`}>
                      <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-[#f1f7f0]"><MapPin size={16} /></span>
                      <span className="min-w-0 flex-1"><span className="flex items-center gap-2 text-sm font-bold">{address.label}{address.isDefault ? <span className="rounded-full bg-[#e7f6e7] px-2 py-0.5 text-[9px] font-bold">Default</span> : null}</span><span className="mt-0.5 block text-xs leading-5 text-[#74736c]">{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ""}, Surat {address.postalCode}</span></span>
                      {selected ? <Check size={17} className="mt-1 shrink-0 text-[#079a31]" /> : null}
                    </button>;
                  })}
                </div>
              </div> : !user ? <p className="mb-5 rounded-xl bg-[#f5faf3] px-4 py-3 text-xs text-[#4f5a50]"><Link href="/login" onClick={onClose} className="font-bold text-[#087e2c]">Log in</Link> to use your saved addresses.</p> : null}

              <p className="text-[11px] font-extrabold uppercase tracking-[.14em] text-[#8b938c]">Areas we deliver to</p>
              <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                {areas.map((area) => {
                  const selected = current?.source === "area" && current.title === area.name;
                  return <button key={area.name} type="button" onClick={() => choose(fromArea(area))} className={`flex items-center justify-between gap-2 rounded-xl px-3 py-3 text-left text-sm ${selected ? "bg-[#f5faf3] font-bold" : "hover:bg-[#fafcf9]"}`}>
                    <span><span className="block font-semibold">{area.name}</span><span className="text-[11px] text-[#7a827b]">Surat {area.postalCode}</span></span>
                    {selected ? <Check size={16} className="text-[#079a31]" /> : null}
                  </button>;
                })}
              </div>
              {areas.length === 0 ? <p className="mt-3 text-sm text-[#74736c]">No matching area. We deliver in Surat (394xxx and 395xxx).</p> : null}
            </div>
          </section>
        </motion.div>
      </div> : null}
    </AnimatePresence>,
    document.body,
  );
}