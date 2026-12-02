"use client";

import { ArrowRight, Clock3, MapPin, PackageCheck, Store, Tag } from "lucide-react";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CartDrawer } from "@/components/cart-drawer";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { CartItem, Category, Product } from "@/lib/contracts";
import { ProductMedia } from "./product-media";

const CART_KEY = "uk_cart";

const heroFade =
  "linear-gradient(to right, transparent 0%, rgba(0,0,0,.35) 18%, #000 42%)";

export default function Storefront({
  user,
  categories,
  products = [],
}: {
  user?: { name: string; role: string } | null;
  categories: Category[];
  products?: Product[];
}) {
  const visibleCategories = categories.filter((c) => c.active).slice(0, 8);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    try {
      setCart(JSON.parse(localStorage.getItem(CART_KEY) ?? "[]"));
    } catch {
      setCart([]);
    }
    setCartReady(true);
  }, []);
  useEffect(() => {
    if (cartReady) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, cartReady]);

  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) =>
      sum +
      (products.find((product) => product.id === item.productId)?.price ?? 0) *
        item.quantity,
    0,
  );

  function change(productId: string, delta: number) {
    const stock =
      products.find((product) => product.id === productId)?.stock ?? 0;
    setCart((current) => {
      const existing = current.find((item) => item.productId === productId);
      if (!existing && delta > 0 && stock > 0)
        return [...current, { productId, quantity: 1 }];
      return current
        .map((item) =>
          item.productId === productId
            ? {
                ...item,
                quantity: Math.min(stock, Math.max(0, item.quantity + delta)),
              }
            : item,
        )
        .filter((item) => item.quantity > 0);
    });
  }

  return (
    <main className="min-h-screen bg-white">
      <SiteHeader
        user={user}
        cartCount={count}
        onCartClick={() => setCartOpen(true)}
      />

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
        <div className="container-shell relative z-10 flex min-h-100 items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-2xl py-6"
          >
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#eef6d8] px-3 py-1.5 text-xs font-bold uppercase text-[#1f6f2c]">
              <MapPin size={13} /> Only in Surat
            </div>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.18] tracking-[-.03em] text-[#151815] sm:text-5xl lg:text-[52px]">
              Everything Surat Needs,
              <br />
              <span className="text-[#079a31]">
                Delivered in 2 Hrs or Less!
              </span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-[#3f4842] sm:text-lg">
              From groceries to gadgets, we deliver everything across Surat in 2
              hours or less.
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
            {
              icon: "/icons/delivery.png",
              title: "2 Hrs or Less Delivery",
              copy: "Lightning fast delivery across Surat",
            },
            {
              icon: "/icons/trust_safe.png",
              title: "Trusted & Safe",
              copy: "100% original products at best prices",
            },
            {
              icon: "/icons/return.png",
              title: "Easy Returns",
              copy: "Hassle-free returns within 7 days",
            },
            {
              icon: "/icons/headphone.png",
              title: "Local Support",
              copy: "Surat based support team",
            },
          ].map(({ icon, title, copy }, index) => (
            <div
              key={title}
              className={`flex items-center gap-4 px-6 py-5 ${index ? "border-t border-[#e8ede7] sm:border-t-0 lg:border-l" : ""}`}
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#edf8ec]">
                <img src={icon} alt={title} className="size-10" />
              </span>
              <div>
                <strong className="block text-[15px] font-bold text-[#151815]">
                  {title}
                </strong>
                <span className="mt-1 block max-w-42.5 text-[13px] leading-5 text-[#59625b]">
                  {copy}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CATEGORIES */}
      <section id="categories" className="container-shell py-10 md:py-12">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold tracking-[-.02em] text-[#151815] md:text-2xl">
            Shop by Category
          </h2>
          <Link
            href="/shop"
            className="flex items-center gap-1.5 text-sm font-bold text-[#078d30]"
          >
            View All Categories <ArrowRight size={15} />
          </Link>
        </div>
        <div className="hide-scrollbar flex gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible xl:grid-cols-8">
          {visibleCategories.map((category) => (
            <motion.div
              key={category.slug}
              whileHover={{ y: -4 }}
              className="min-w-35"
            >
              <Link
                href={`/shop?category=${encodeURIComponent(category.slug)}`}
                className="flex h-full flex-col items-center justify-between rounded-xl bg-[#f3f4f3] px-3 pb-3 pt-4 text-center shadow-[0_2px_8px_rgba(0,0,0,.04)] transition hover:bg-white hover:shadow-[0_8px_20px_rgba(29,66,35,.10)]"
              >
                <ProductMedia
                  imageUrl={category.imageUrl}
                  name={category.name}
                  className="size-23 object-contain"
                />
                <strong className="mt-3 block text-[13px] font-semibold text-[#151815]">
                  {category.name}
                </strong>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* WHY SHOP WITH UK STORE */}
      <section className="container-shell pb-14 md:pb-16">
        <div className="overflow-hidden rounded-2xl border border-[#dce7dc] bg-[#eef5ec]">
          <div className="grid lg:grid-cols-[400px_1fr]">
            <div className="flex items-center justify-between gap-4 px-8 py-1">
              <h2 className="text-[26px] font-bold leading-snug tracking-[-.02em] text-[#151815]">
                Why Shop with
                <br />
                <span className="text-[#079a31]">UK Store?</span>
              </h2>
              <img
                src="/icons/delivery.png"
                alt="Scooter delivery"
                className="size-28 shrink-0 object-contain"
              />
            </div>
            <div className="m-3 grid rounded-xl bg-white sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  Icon: MapPin,
                  title: "Only for Surat",
                  copy: "We deliver only in Surat to ensure faster delivery.",
                },
                {
                  Icon: Clock3,
                  title: "2 Hrs or Less",
                  copy: "Our promise: Delivering in 2 hours or less, always.",
                },
                {
                  Icon: Tag,
                  title: "Best Prices",
                  copy: "Get the best quality products at best prices.",
                },
                {
                  Icon: Store,
                  title: "Your Local Store",
                  copy: "We are from Surat, for Surat.",
                },
              ].map(({ Icon, title, copy }) => (
                <div key={title} className="flex items-center gap-3 p-5">
                  <Icon
                    size={38}
                    strokeWidth={1.5}
                    className="shrink-0 text-[#079a31]"
                  />
                  <div>
                    <strong className="block text-sm font-bold text-[#151815]">
                      {title}
                    </strong>
                    <p className="mt-1.5 text-xs leading-5 text-[#59625b]">
                      {copy}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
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
