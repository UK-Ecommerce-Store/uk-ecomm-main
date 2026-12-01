import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: { default: "UK Store — Surat's local store", template: "%s · UK Store" },
  description: "Everything Surat needs, with live inventory, local delivery and rider tracking.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={poppins.variable}>
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="apple-touch-icon" type="image/svg+xml" href="/icon-192.svg" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icon-192.svg" />
        <link rel="icon" type="image/png" sizes="16x16" href="/icon-192.svg" />
      </head>
      <body>{children}</body>
    </html>
  );
}
