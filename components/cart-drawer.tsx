"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, X, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { ProductMedia } from "@/components/product-media";
import type { CartItem, Product } from "@/lib/contracts";

interface CartDrawerProps {
  cart: CartItem[];
  products: Product[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  change: (productId: string, delta: number) => void;
  setCart: (items: CartItem[]) => void;
}

export function CartDrawer({
  cart,
  products,
  cartOpen,
  setCartOpen,
  change,
  setCart,
}: CartDrawerProps) {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + (products.find((product) => product.id === item.productId)?.price ?? 0) * item.quantity,
    0
  );

  function removeItem(productId: string) {
    setCart(cart.filter((item) => item.productId !== productId));
  }

  function emptyCart() {
    setCart([]);
  }

  return (
    <AnimatePresence>
      {cartOpen ? (
        <>
          <motion.button
            aria-label="Close basket"
            onClick={() => setCartOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-99980 bg-black/35 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", bounce: 0, duration: 0.4 }}
            className="fixed inset-x-0 bottom-0 z-99990 flex max-h-[88vh] flex-col rounded-t-2xl bg-white p-5 shadow-2xl md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-full md:max-w-md md:rounded-none"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15 md:hidden" />
            <div className="flex items-center justify-between border-b border-[#e8eee7] pb-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[.14em] text-[#079a31]">Your cart</p>
                <h2 className="mt-1 text-2xl font-black">{count} items</h2>
              </div>
              <button type="button" onClick={() => setCartOpen(false)} className="grid size-10 place-items-center rounded-lg border border-black/8 bg-white">
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 flex-1 space-y-3 overflow-y-auto pr-1">
              {cart.map((item) => {
                const product = products.find((entry) => entry.id === item.productId);
                if (!product) return null;
                return (
                  <div key={product.id} className="flex items-center gap-3 rounded-xl border border-[#e5ebe4] bg-[#fbfdfb] p-3">
                    <ProductMedia imageUrl={product.imageUrl} name={product.name} className="size-16 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate text-sm font-bold">{product.name}</strong>
                      <span className="mt-1 block text-xs text-[#737d74]">₹{product.price} × {item.quantity}</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border border-[#dce5dc] bg-white p-1">
                      <button type="button" onClick={() => change(product.id, -1)} className="grid size-7 place-items-center">
                        <Minus size={13} />
                      </button>
                      <strong className="w-4 text-center text-xs">{item.quantity}</strong>
                      <button type="button" onClick={() => change(product.id, 1)} className="grid size-7 place-items-center rounded-md bg-[#eef8ed] text-[#079a31]">
                        <Plus size={13} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(product.id)}
                      aria-label={`Remove ${product.name}`}
                      className="text-[#7a837b] hover:text-[#079a31] transition"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
              {cart.length === 0 ? (
                <div className="grid min-h-56 place-items-center text-center">
                  <div>
                    <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#edf7ec] text-[#079a31]">
                      <ShoppingBag size={24} />
                    </span>
                    <h3 className="mt-4 font-black">Your cart is empty</h3>
                    <p className="mt-1 text-xs text-[#788178]">Add products to continue.</p>
                  </div>
                </div>
              ) : null}
            </div>

            {cart.length > 0 ? (
              <div className="border-t border-[#e5ebe4] pt-5">
                <div className="flex justify-between text-xl font-black">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>
                <p className="mt-2 text-xs text-[#748075]">Delivery is free on orders over ₹499.</p>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={emptyCart}
                    className="mt-3 w-full rounded-lg border border-[#dfe6df] bg-white px-3 py-2 text-xs font-bold text-[#3d473f] hover:bg-[#f3f4f3] transition"
                  >
                    Empty cart
                  </button>
                )}
                <Link href="/checkout" className="mt-3 block rounded-lg bg-[#079a31] py-4 text-center text-sm font-extrabold text-white">
                  Continue to checkout
                </Link>
              </div>
            ) : null}
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}
