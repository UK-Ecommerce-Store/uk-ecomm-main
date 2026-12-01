"use client";

import { ArrowRight, Clock3, Headphones, MapPin, PackageCheck, RotateCcw, ShieldCheck, Store, Tag, Truck } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { Category } from "@/lib/contracts";

const categoryFallback = [
  { name: "Grocery", slug: "grocery", icon: "/icons/grocery.svg" },
  { name: "Electronics", slug: "electronics", icon: "/icons/electronics.svg" },
  { name: "Fashion", slug: "fashion", icon: "/icons/fashion.svg" },
  { name: "Home & Kitchen", slug: "home-kitchen", icon: "/icons/home-kitchen.svg" },
  { name: "Beauty", slug: "beauty", icon: "/icons/beauty.svg" },
  { name: "Baby Care", slug: "baby-care", icon: "/icons/baby-care.svg" },
  { name: "Sports", slug: "sports", icon: "/icons/sports.svg" },
  { name: "Stationery", slug: "stationery", icon: "/icons/stationery.svg" },
];

function resolveIcon(icon: string | undefined, index: number): string {
  if (icon && icon.startsWith("/icons/")) return icon;
  return categoryFallback[index % categoryFallback.length].icon;
}

const heroFade = "linear-gradient(to right, transparent 0%, rgba(0,0,0,.35) 18%, #000 42%)";

export default function Storefront({ user, categories }: { user?: { name: string; role: string } | null; categories: Category[] }) {
  const visibleCategories = (categories.length ? categories : categoryFallback).slice(0, 8);
  return (
    <main className="min-h-screen bg-white">
      <SiteHeader user={user} />

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#f1f7ef] pb-16">
        <div
          className="absolute inset-y-0 right-0 w-full bg-cover bg-center opacity-30 lg:w-[68%] lg:opacity-100"
          style={{
            backgroundImage: "url('/surat.jpg')",
            WebkitMaskImage: heroFade,
            maskImage: heroFade,
          }}
        />
        <div className="container-shell relative z-10 flex min-h-[400px] items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-[560px] py-12"
          >
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#eef6d8] px-3 py-1.5 text-xs font-bold uppercase text-[#1f6f2c]">
              <MapPin size={13} /> Only in Surat
            </div>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.18] tracking-[-.03em] text-[#151815] sm:text-5xl lg:text-[52px]">
              Everything Surat Needs,
              <br />
              <span className="text-[#079a31]">Delivered in 2 Hrs or Less</span>!
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-[#3f4842] sm:text-lg">
              From groceries to gadgets, we deliver everything across Surat in 2 hours or less.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-md bg-[#079a31] px-8 py-3.5 text-sm font-bold text-white transition hover:bg-[#07852b]"
              >
                Shop Now <ArrowRight size={16} />
              </Link>
              <a
                href="#categories"
                className="inline-flex items-center gap-2 rounded-md border border-[#9bcda7] bg-white px-8 py-3.5 text-sm font-bold text-[#172019] transition hover:bg-[#f6faf4]"
              >
                Shop by Category
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FEATURE BAR (overlaps hero) */}
      <section className="container-shell relative z-20 -mt-12">
        <div className="grid overflow-hidden rounded-2xl border border-[#e8ede7] bg-white shadow-[0_12px_36px_rgba(32,69,39,.10)] sm:grid-cols-2 lg:grid-cols-4">
          {[
            { Icon: Truck, title: "2 Hrs or Less Delivery", copy: "Lightning fast delivery across Surat" },
            { Icon: ShieldCheck, title: "Trusted & Safe", copy: "100% original products at best prices" },
            { Icon: RotateCcw, title: "Easy Returns", copy: "Hassle-free returns within 7 days" },
            { Icon: Headphones, title: "Local Support", copy: "Surat based support team" },
          ].map(({ Icon, title, copy }, index) => (
            <div
              key={title}
              className={`flex items-center gap-4 px-6 py-5 ${index ? "border-t border-[#e8ede7] sm:border-t-0 lg:border-l" : ""}`}
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#edf8ec] text-[#079a31]">
                <Icon size={26} strokeWidth={1.8} />
              </span>
              <div>
                <strong className="block text-[15px] font-bold text-[#151815]">{title}</strong>
                <span className="mt-1 block max-w-[170px] text-[13px] leading-5 text-[#59625b]">{copy}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CATEGORIES */}
      <section id="categories" className="container-shell py-10 md:py-12">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold tracking-[-.02em] text-[#151815] md:text-2xl">Shop by Category</h2>
          <Link href="/shop" className="flex items-center gap-1.5 text-sm font-bold text-[#078d30]">
            View All Categories <ArrowRight size={15} />
          </Link>
        </div>
        <div className="hide-scrollbar flex gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible xl:grid-cols-8">
          {visibleCategories.map((category, index) => {
            const entry = category as Category & { icon?: string };
            return (
              <motion.div key={entry.slug} whileHover={{ y: -4 }} className="min-w-[140px]">
                <Link
                  href={`/shop?category=${encodeURIComponent(entry.slug)}`}
                  className="flex h-full flex-col items-center justify-between rounded-xl bg-[#f3f4f3] px-3 pb-3 pt-4 text-center shadow-[0_2px_8px_rgba(0,0,0,.04)] transition hover:bg-white hover:shadow-[0_8px_20px_rgba(29,66,35,.10)]"
                >
                  <img src={resolveIcon(entry.icon, index)} alt={entry.name} className="size-[92px] object-contain" />
                  <strong className="mt-3 block text-[13px] font-semibold text-[#151815]">{entry.name}</strong>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* WHY SHOP WITH UK STORE */}
      <section className="container-shell pb-14 md:pb-16">
        <div className="overflow-hidden rounded-2xl border border-[#dce7dc] bg-[#eef5ec]">
          <div className="grid lg:grid-cols-[400px_1fr]">
            <div className="flex items-center justify-between gap-4 px-8 py-6">
              <h2 className="text-[26px] font-bold leading-snug tracking-[-.02em] text-[#151815]">
                Why Shop with
                <br />
                <span className="text-[#079a31]">UK Store?</span>
              </h2>
              <img src="/icons/scooter.svg" alt="Scooter delivery" className="size-28 shrink-0 object-contain" />
            </div>
            <div className="m-3 grid rounded-xl bg-white sm:grid-cols-2 xl:grid-cols-4">
              {[
                { Icon: MapPin, title: "Only for Surat", copy: "We deliver only in Surat to ensure faster delivery." },
                { Icon: Clock3, title: "2 Hrs or Less", copy: "Our promise: Delivering in 2 hours or less, always." },
                { Icon: Tag, title: "Best Prices", copy: "Get the best quality products at best prices." },
                { Icon: Store, title: "Your Local Store", copy: "We are from Surat, for Surat." },
              ].map(({ Icon, title, copy }) => (
                <div key={title} className="flex items-start gap-3 p-5">
                  <Icon size={38} strokeWidth={1.5} className="shrink-0 text-[#079a31]" />
                  <div>
                    <strong className="block text-sm font-bold text-[#151815]">{title}</strong>
                    <p className="mt-1.5 text-xs leading-5 text-[#59625b]">{copy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-y border-[#e2e9e1] bg-[#f5faf3]">
        <div className="container-shell flex flex-col items-start justify-between gap-6 py-10 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.13em] text-[#078d30]">
              <PackageCheck size={15} /> Local commerce, simplified
            </span>
            <h2 className="mt-2 text-3xl font-black tracking-[-.04em]">Need something today?</h2>
            <p className="mt-2 text-sm text-[#667067]">Browse the live catalog and place your Surat order in minutes.</p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-lg bg-[#151815] px-7 py-4 text-sm font-extrabold text-white"
          >
            Start shopping <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}