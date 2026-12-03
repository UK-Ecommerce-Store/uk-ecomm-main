"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { CustomerAddress } from "@/lib/contracts";

export type DeliveryLocation = {
  source: "saved" | "area" | "gps";
  /** Short heading, e.g. "Home" or "Adajan" */
  title: string;
  /** Full line, e.g. "Near Gujarat Gas Circle, Surat 395009" */
  subtitle: string;
  postalCode: string;
  addressId?: string;
  latitude?: number | null;
  longitude?: number | null;
};

export const SURAT_AREAS = [
  { name: "Adajan", postalCode: "395009" },
  { name: "Althan", postalCode: "395017" },
  { name: "Athwa", postalCode: "395001" },
  { name: "Bhatar", postalCode: "395017" },
  { name: "City Light", postalCode: "395007" },
  { name: "Dumas Road", postalCode: "395007" },
  { name: "Katargam", postalCode: "395004" },
  { name: "Limbayat", postalCode: "394210" },
  { name: "Magdalla", postalCode: "395007" },
  { name: "Majura Gate", postalCode: "395002" },
  { name: "Nanpura", postalCode: "395001" },
  { name: "Pal", postalCode: "395009" },
  { name: "Pandesara", postalCode: "394221" },
  { name: "Parvat Patia", postalCode: "395010" },
  { name: "Piplod", postalCode: "395007" },
  { name: "Rander", postalCode: "395005" },
  { name: "Sachin", postalCode: "394230" },
  { name: "Sarthana", postalCode: "395006" },
  { name: "Udhna", postalCode: "394210" },
  { name: "Varachha", postalCode: "395006" },
  { name: "Vesu", postalCode: "395007" },
] as const;

export const isServiceablePostalCode = (code: string) => /^(394|395)\d{3}$/.test(code);

/* ---------- tiny external store (localStorage + event) ---------- */

const KEY = "uk-delivery-location";
const EVENT = "uk-delivery-location-change";

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function readRaw() {
  try { return window.localStorage.getItem(KEY); } catch { return null; }
}

function parse(raw: string | null): DeliveryLocation | null {
  if (!raw) return null;
  try { return JSON.parse(raw) as DeliveryLocation; } catch { return null; }
}

export function readDeliveryLocation() { return parse(readRaw()); }

export function setDeliveryLocation(location: DeliveryLocation | null) {
  try {
    if (location) window.localStorage.setItem(KEY, JSON.stringify(location));
    else window.localStorage.removeItem(KEY);
  } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event(EVENT));
}

/** Use anywhere (header, checkout, shop) to read the selected delivery location. */
export function useDeliveryLocation() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  return useMemo(() => parse(raw), [raw]);
}

/* ---------- builders ---------- */

export function fromSavedAddress(address: CustomerAddress): DeliveryLocation {
  const area = address.addressLine2?.trim() || address.addressLine1.trim();
  return {
    source: "saved",
    title: address.label,
    subtitle: `${area}, Surat ${address.postalCode}`,
    postalCode: address.postalCode,
    addressId: address.id,
    latitude: address.latitude ?? null,
    longitude: address.longitude ?? null,
  };
}

export function fromArea(area: { name: string; postalCode: string }): DeliveryLocation {
  return { source: "area", title: area.name, subtitle: `${area.name}, Surat ${area.postalCode}`, postalCode: area.postalCode };
}

/** Browser GPS -> reverse geocode -> must be a serviceable Surat pincode. */
export async function detectCurrentLocation(): Promise<DeliveryLocation> {
  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("This device doesn't support location. Search your area instead."));
    navigator.geolocation.getCurrentPosition(resolve, () => reject(new Error("Allow location access in your browser, or search your area instead.")), {
      enableHighAccuracy: true, timeout: 12000, maximumAge: 60000,
    });
  });
  const { latitude, longitude } = position.coords;
  // Nominatim is fine for low volume. For production, proxy this through your own
  // /api route (or swap in Google/Mapbox geocoding) so you can cache and rate limit.
  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${latitude}&lon=${longitude}`, {
    headers: { "Accept-Language": "en" },
  });
  if (!response.ok) throw new Error("Couldn't read your address. Search your area instead.");
  const result = await response.json();
  const address = result.address ?? {};
  const postalCode = String(address.postcode ?? "").replace(/\s/g, "");
  if (!isServiceablePostalCode(postalCode)) {
    throw new Error("We don't deliver to this location yet. We serve Surat (394xxx and 395xxx).");
  }
  const area: string = address.suburb ?? address.neighbourhood ?? address.city_district ?? address.village ?? "Surat";
  return { source: "gps", title: area, subtitle: `${area}, Surat ${postalCode}`, postalCode, latitude, longitude };
}

/* ---------- saved addresses for logged-in customers ---------- */

export function useSavedAddresses(enabled: boolean) {
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!enabled) {
      setAddresses([]); setLoaded(false);
      // Logged out: never keep a previous account's saved address as the delivery location.
      if (readDeliveryLocation()?.source === "saved") setDeliveryLocation(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch("/api/account/addresses", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((json) => { if (!cancelled) setAddresses((json.data ?? []) as CustomerAddress[]); })
      .catch(() => undefined)
      .finally(() => { if (!cancelled) { setLoading(false); setLoaded(true); } });
    return () => { cancelled = true; };
  }, [enabled, version]);

  // Keep the header in sync with the address book:
  // - no choice yet            -> default (or first) saved address
  // - saved address edited     -> refresh its text
  // - saved address deleted    -> fall back to the default
  // - area / GPS picked by user -> respected, left alone
  useEffect(() => {
    if (!enabled || !loaded) return;
    const current = readDeliveryLocation();
    if (current && current.source !== "saved") return;
    if (current?.addressId) {
      const match = addresses.find((a) => a.id === current.addressId);
      if (match) {
        const next = fromSavedAddress(match);
        if (JSON.stringify(next) !== JSON.stringify(current)) setDeliveryLocation(next);
        return;
      }
    }
    const fallback = addresses.find((a) => a.isDefault) ?? addresses[0];
    if (fallback) setDeliveryLocation(fromSavedAddress(fallback));
    else if (current) setDeliveryLocation(null);
  }, [addresses, enabled, loaded]);

  return { addresses, loading, loaded, reload };
}