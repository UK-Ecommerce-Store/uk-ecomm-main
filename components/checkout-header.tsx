// "use client";

// import { SiteHeader } from "@/components/site-header";
// import { useEffect, useState } from "react";

// const CART_KEY = "uk_cart";

// export function CheckoutHeader() {
//   const [cartCount, setCartCount] = useState(0);
//   useEffect(() => {
//     try {
//       setCartCount(JSON.parse(localStorage.getItem(CART_KEY) ?? "[]").reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0));
//     } catch {}
//   }, []);
//   return <SiteHeader cartCount={cartCount} onCartClick={() => {}} />;
// }

"use client";

import { SiteHeader } from "@/components/site-header";
import { CartItem, Product } from "@/lib/contracts";
import { CartDrawer } from "@/components/cart-drawer";
import Link from "next/dist/client/link";
import { useEffect, useState } from "react";

const CART_KEY = "uk_cart";

export function CheckoutHeader({
  user,
  products = [],
}: {
  user?: { name: string; role: string } | null;
  products?: Product[];
}) {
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
    <div>
      <SiteHeader
        user={user}
        cartCount={count}
        onCartClick={() => setCartOpen(true)}
      />
      <CartDrawer
        cart={cart}
        products={products}
        cartOpen={cartOpen}
        setCartOpen={setCartOpen}
        change={change}
        setCart={setCart}
      />
    </div>
  );
}
