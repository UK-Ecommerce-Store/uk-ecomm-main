"use client";

import { motion } from "motion/react";
import { ArrowUpDown, Minus, Plus, Search, ShoppingBag, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ProductMedia } from "@/components/product-media";
import { CartDrawer } from "@/components/cart-drawer";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { CartItem, Category, Product } from "@/lib/contracts";

const CART_KEY = "uk_cart";

type SortKey = "relevance" | "price-asc" | "price-desc" | "discount" | "name-asc" | "name-desc";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "discount", label: "Biggest discount" },
  { value: "name-asc", label: "Name: A to Z" },
  { value: "name-desc", label: "Name: Z to A" },
];

const discountOf = (p: Product) => (p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0);

export function Shopfront({ products, categories, user }: { products: Product[]; categories: Category[]; user?: { name: string; role: string } | null }) {
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Sort & filter state
  const [sort, setSort] = useState<SortKey>("relevance");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [minDiscount, setMinDiscount] = useState(0);

  useEffect(() => {
    const requestedQuery = params.get("q") ?? "";
    const requestedCategory = params.get("category") ?? "all";
    setQuery(requestedQuery);
    setCategory(categories.some((entry) => entry.slug === requestedCategory) ? requestedCategory : "all");
    if (params.get("cart") === "open") setCartOpen(true);
  }, [params, categories]);

  useEffect(() => {
    try { setCart(JSON.parse(localStorage.getItem(CART_KEY) ?? "[]")); } catch { setCart([]); }
    setCartReady(true);
  }, []);

  useEffect(() => { if (cartReady) localStorage.setItem(CART_KEY, JSON.stringify(cart)); }, [cart, cartReady]);

  const priceBounds = useMemo(() => {
    if (!products.length) return { min: 0, max: 0 };
    const prices = products.map((p) => p.price);
    return { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) };
  }, [products]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const min = minPrice === "" ? null : Number(minPrice);
    const max = maxPrice === "" ? null : Number(maxPrice);

    const result = products.filter((product) => {
      const categoryMatches = category === "all" || product.categorySlug === category;
      const searchText = `${product.name} ${product.category} ${product.description} ${product.sku}`.toLowerCase();
      if (!categoryMatches || (needle && !searchText.includes(needle))) return false;
      if (min !== null && !Number.isNaN(min) && product.price < min) return false;
      if (max !== null && !Number.isNaN(max) && product.price > max) return false;
      if (inStockOnly && product.stock <= 0) return false;
      const discount = discountOf(product);
      if (onSaleOnly && discount <= 0) return false;
      if (minDiscount > 0 && discount < minDiscount) return false;
      return true;
    });

    // Copy before sorting so the original (relevance) order is preserved
    const sorted = [...result];
    switch (sort) {
      case "price-asc": sorted.sort((a, b) => a.price - b.price); break;
      case "price-desc": sorted.sort((a, b) => b.price - a.price); break;
      case "discount": sorted.sort((a, b) => discountOf(b) - discountOf(a)); break;
      case "name-asc": sorted.sort((a, b) => a.name.localeCompare(b.name)); break;
      case "name-desc": sorted.sort((a, b) => b.name.localeCompare(a.name)); break;
      default: break;
    }
    // Keep sold-out items at the bottom unless the person sorts by name
    if (sort !== "name-asc" && sort !== "name-desc") {
      sorted.sort((a, b) => Number(a.stock <= 0) - Number(b.stock <= 0));
    }
    return sorted;
  }, [products, category, query, sort, minPrice, maxPrice, inStockOnly, onSaleOnly, minDiscount]);

  const activeFilters = useMemo(() => {
    const chips: { key: string; label: string; clear: () => void }[] = [];
    if (minPrice !== "" || maxPrice !== "") {
      chips.push({
        key: "price",
        label: `₹${minPrice || priceBounds.min} – ₹${maxPrice || priceBounds.max}`,
        clear: () => { setMinPrice(""); setMaxPrice(""); },
      });
    }
    if (inStockOnly) chips.push({ key: "stock", label: "In stock", clear: () => setInStockOnly(false) });
    if (onSaleOnly) chips.push({ key: "sale", label: "On sale", clear: () => setOnSaleOnly(false) });
    if (minDiscount > 0) chips.push({ key: "disc", label: `${minDiscount}% off or more`, clear: () => setMinDiscount(0) });
    return chips;
  }, [minPrice, maxPrice, inStockOnly, onSaleOnly, minDiscount, priceBounds]);

  function clearFilters() {
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setOnSaleOnly(false);
    setMinDiscount(0);
  }

  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + (products.find((product) => product.id === item.productId)?.price ?? 0) * item.quantity, 0);

  function change(productId: string, delta: number) {
    const stock = products.find((product) => product.id === productId)?.stock ?? 0;
    setCart((current) => {
      const existing = current.find((item) => item.productId === productId);
      if (!existing && delta > 0 && stock > 0) return [...current, { productId, quantity: 1 }];
      return current.map((item) => item.productId === productId ? { ...item, quantity: Math.min(stock, Math.max(0, item.quantity + delta)) } : item).filter((item) => item.quantity > 0);
    });
  }

  const chipBase = "rounded-lg border px-3 py-2 text-xs font-bold transition";
  const chipOn = "border-[#079a31] bg-[#eef8ed] text-[#078d30]";
  const chipOff = "border-[#dfe6df] bg-white text-[#3d473f] hover:border-[#bcd2c0]";

  return (
    <main className="min-h-screen bg-[#f7faf6]">
      <SiteHeader user={user} cartCount={count} onCartClick={() => setCartOpen(true)} onSearchClick={() => searchRef.current?.focus()} />

      <section className="border-b border-[#e5ebe4] bg-white">
        <div className="container-shell py-7 md:py-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-[#079a31]">Live Surat catalog</p><h1 className="mt-2 text-4xl font-black tracking-tighter md:text-5xl">Shop everything local.</h1><p className="mt-2 text-sm text-[#667067]">Live inventory, clear prices and quick doorstep delivery.</p></div>
            <label className="flex h-13 w-full items-center gap-3 rounded-xl border border-[#dce5db] bg-[#fbfdfb] px-4 shadow-[0_4px_18px_rgba(22,59,29,.04)] lg:max-w-lg">
              <Search size={18} className="text-[#6d766e]" />
              <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} className="h-12 w-full bg-transparent text-sm outline-none" placeholder="Search products, categories or SKU…" />
              {query ? <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="grid size-8 place-items-center rounded-lg hover:bg-[#edf4ec]"><X size={15} /></button> : null}
            </label>
          </div>
        </div>
      </section>

      {/* CATEGORY GRID */}
      <section className="container-shell py-6 md:py-8">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold tracking-[-.02em] text-[#151815] md:text-2xl">
            Shop by Category
          </h2>
        </div>
        <div className="hide-scrollbar flex gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible xl:grid-cols-8">
          <button type="button" onClick={() => setCategory("all")} className={`whitespace-nowrap rounded-lg border px-4 py-2.5 text-xs font-extrabold transition ${category === "all" ? "border-[#079a31] bg-[#079a31] text-white" : "border-[#dfe6df] bg-white text-[#3d473f] hover:border-[#bcd2c0]"}`}>All products</button>
          {categories.filter((c) => c.active).map((cat) => (
            <motion.div key={cat.id} whileHover={{ y: -4 }} className="min-w-35">
              <button
                type="button"
                onClick={() => setCategory(cat.slug)}
                className={`flex h-full flex-col items-center justify-between rounded-xl px-3 pb-3 pt-4 text-center transition ${
                  category === cat.slug
                    ? "bg-[#eef8ed] shadow-[0_0_0_2px_#079a31]"
                    : "bg-[#f3f4f3] hover:bg-white hover:shadow-[0_8px_20px_rgba(29,66,35,.10)]"
                }`}
              >
                <ProductMedia
                  imageUrl={cat.imageUrl}
                  name={cat.name}
                  className="size-23 object-contain"
                />
                <strong className="mt-3 block text-[13px] font-semibold text-[#151815]">
                  {cat.name}
                </strong>
              </button>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="container-shell py-7 pb-16 md:py-10 md:pb-20">
        {/* SORT & FILTER BAR */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#788179]">
            <span>{filtered.length} {filtered.length === 1 ? "product" : "products"}</span>
            {query ? <span className="truncate">· Search: “{query}”</span> : <span className="text-[#079a31]">· Live stock</span>}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="filter-panel"
              className={`flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-bold transition ${filtersOpen || activeFilters.length ? chipOn : chipOff}`}
            >
              <SlidersHorizontal size={14} />
              Filters
              {activeFilters.length > 0 ? <span className="grid size-5 place-items-center rounded-full bg-[#079a31] text-[10px] font-black text-white">{activeFilters.length}</span> : null}
            </button>

            <label className="flex h-10 items-center gap-2 rounded-lg border border-[#dfe6df] bg-white pl-3 pr-2 text-xs font-bold text-[#3d473f]">
              <ArrowUpDown size={14} className="text-[#6d766e]" />
              <span className="sr-only">Sort products</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="cursor-pointer bg-transparent py-2 pr-1 text-xs font-bold outline-none"
              >
                {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
          </div>
        </div>

        {/* FILTER PANEL */}
        {filtersOpen ? (
          <motion.div
            id="filter-panel"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 grid gap-5 rounded-xl border border-[#e2e9e1] bg-white p-4 shadow-[0_4px_16px_rgba(33,68,39,.035)] md:grid-cols-3 md:p-5"
          >
            <div>
              <p className="mb-2 text-xs font-extrabold text-[#151815]">Price range (₹)</p>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={minPrice}
                  onChange={(event) => setMinPrice(event.target.value)}
                  placeholder={String(priceBounds.min)}
                  aria-label="Minimum price"
                  className="h-10 w-full rounded-lg border border-[#dce5db] bg-[#fbfdfb] px-3 text-sm outline-none focus:border-[#079a31]"
                />
                <span className="text-xs text-[#788179]">to</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={maxPrice}
                  onChange={(event) => setMaxPrice(event.target.value)}
                  placeholder={String(priceBounds.max)}
                  aria-label="Maximum price"
                  className="h-10 w-full rounded-lg border border-[#dce5db] bg-[#fbfdfb] px-3 text-sm outline-none focus:border-[#079a31]"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-extrabold text-[#151815]">Availability & offers</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={inStockOnly} onClick={() => setInStockOnly((v) => !v)} className={`${chipBase} ${inStockOnly ? chipOn : chipOff}`}>In stock only</button>
                <button type="button" aria-pressed={onSaleOnly} onClick={() => setOnSaleOnly((v) => !v)} className={`${chipBase} ${onSaleOnly ? chipOn : chipOff}`}>On sale</button>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-extrabold text-[#151815]">Minimum discount</p>
              <div className="flex flex-wrap gap-2">
                {[0, 10, 20, 30].map((value) => (
                  <button key={value} type="button" aria-pressed={minDiscount === value} onClick={() => setMinDiscount(value)} className={`${chipBase} ${minDiscount === value ? chipOn : chipOff}`}>
                    {value === 0 ? "Any" : `${value}%+`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#edf1ec] pt-4 md:col-span-3">
              <button type="button" onClick={clearFilters} disabled={activeFilters.length === 0} className="rounded-lg px-4 py-2 text-xs font-bold text-[#3d473f] transition hover:bg-[#edf4ec] disabled:text-[#9ca39d] disabled:hover:bg-transparent">Reset filters</button>
              <button type="button" onClick={() => setFiltersOpen(false)} className="rounded-lg bg-[#079a31] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#078d30]">Show {filtered.length} {filtered.length === 1 ? "product" : "products"}</button>
            </div>
          </motion.div>
        ) : null}

        {/* ACTIVE FILTER CHIPS */}
        {activeFilters.length > 0 ? (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {activeFilters.map((chip) => (
              <button key={chip.key} type="button" onClick={chip.clear} className="flex items-center gap-1.5 rounded-full border border-[#079a31] bg-[#eef8ed] py-1.5 pl-3 pr-2 text-xs font-bold text-[#078d30]">
                {chip.label}
                <X size={12} aria-label={`Remove ${chip.label} filter`} />
              </button>
            ))}
            <button type="button" onClick={clearFilters} className="px-2 text-xs font-bold text-[#788179] underline-offset-2 hover:underline">Clear all</button>
          </div>
        ) : null}

        <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5 sm:gap-3 md:grid-cols-[repeat(3,minmax(0,1fr))] md:gap-4 xl:grid-cols-[repeat(4,minmax(0,1fr))]">
          {filtered.map((product, index) => {
            const quantity = cart.find((item) => item.productId === product.id)?.quantity ?? 0;
            const discount = discountOf(product);
            return (
              <motion.article key={product.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * 0.018, .14) }} className="card-hover min-w-0 overflow-hidden rounded-xl border border-[#e2e9e1] bg-white shadow-[0_4px_16px_rgba(33,68,39,.035)]">
                <Link href={`/product/${product.slug}`} className="block p-2.5 pb-0 md:p-3 md:pb-0">
                  <div className="relative"><ProductMedia imageUrl={product.imageUrl} name={product.name} className="aspect-square rounded-lg md:aspect-[1.08]"/>{discount > 0 ? <span className="absolute left-2 top-2 rounded-md bg-[#e9f7d1] px-2 py-1 text-[9px] font-black text-[#247830]">{discount}% OFF</span> : null}{product.stock > 0 && product.stock <= 5 ? <span className="absolute right-2 top-2 rounded-md bg-white/95 px-2 py-1 text-[9px] font-bold text-[#b35e16] shadow">Only {product.stock} left</span> : null}</div>
                  <div className="px-1 pb-3 pt-3 md:px-2 md:pt-4"><p className="truncate text-[9px] font-extrabold uppercase tracking-[.12em] text-[#079a31] md:text-[10px]">{product.category}</p><h2 className="mt-1 line-clamp-2 min-h-10 text-sm font-bold leading-5 tracking-[-.015em] md:min-h-12 md:text-[16px] md:leading-6">{product.name}</h2><p className="mt-1 truncate text-[10px] text-[#7a837b] md:text-xs">{product.unit} · {product.stock} available</p></div>
                </Link>
                <div className="flex flex-col gap-2.5 border-t border-[#edf1ec] px-3 py-3 lg:flex-row lg:items-end lg:justify-between lg:gap-2 md:px-4">
                  <div className="min-w-0 lg:flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-1.5">
                      <strong className="text-base font-black md:text-lg">₹{product.price}</strong>
                      {product.mrp && product.mrp > product.price ? <span className="text-[10px] text-[#9da49e] line-through md:text-xs">₹{product.mrp}</span> : null}
                    </div>
                    <span className="block text-[9px] font-semibold text-[#798179]">incl. local taxes</span>
                  </div>
                  {quantity === 0 ? (
                    <button type="button" disabled={product.stock === 0} onClick={() => change(product.id, 1)} className="w-full shrink-0 rounded-lg border border-[#079a31] bg-white px-3 py-2 text-xs font-extrabold lg:w-auto lg:min-w-17 lg:px-4 text-[#078d30] transition hover:bg-[#079a31] hover:text-white disabled:border-[#d7ddd7] disabled:text-[#9ca39d] disabled:hover:bg-white md:py-2.5">{product.stock === 0 ? "Sold out" : "ADD"}</button>
                  ) : (
                    <div className="flex w-full shrink-0 items-center justify-between rounded-lg bg-[#079a31] p-1 text-white lg:w-auto lg:justify-start lg:gap-2">
                      <button type="button" onClick={() => change(product.id, -1)} aria-label="Decrease quantity" className="grid size-8 place-items-center"><Minus size={14}/></button>
                      <span className="min-w-4 text-center text-xs font-extrabold">{quantity}</span>
                      <button type="button" disabled={quantity >= product.stock} onClick={() => change(product.id, 1)} aria-label="Increase quantity" className="grid size-8 place-items-center rounded-md bg-white text-[#079a31] disabled:opacity-50"><Plus size={14}/></button>
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[#bed0c0] bg-white p-12 text-center">
            <ShoppingBag className="mx-auto text-[#8da090]"/>
            <h3 className="mt-4 text-xl font-black">No matching products</h3>
            <p className="mt-2 text-sm text-[#6f786f]">Try another search term, category or loosen your filters.</p>
            {activeFilters.length > 0 ? <button type="button" onClick={clearFilters} className="mt-5 rounded-lg bg-[#079a31] px-4 py-2.5 text-xs font-extrabold text-white">Clear filters</button> : null}
          </div>
        ) : null}
      </section>
      <SiteFooter />
      <CartDrawer
        cart={cart}
        products={products}
        cartOpen={cartOpen}
        setCartOpen={setCartOpen}
        change={change}
        setCart={setCart}
      />
    </main>
  );
}