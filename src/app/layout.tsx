import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { product } from "@config";
import { env } from "@/server/env";
import "./globals.css";

const sign = localFont({ src: "../../brand/fonts/gabarito.woff2", weight: "400 900", display: "optional", variable: "--sign" });
const text = localFont({ src: "../../brand/fonts/commissioner.woff2", weight: "100 900", display: "optional", variable: "--text" });
const description = "For independent pharmacies. Each prescription side by side: what the patient pays and what the store keeps, on insurance and at your own cash price. The pharmacist decides.";
export const metadata: Metadata = { metadataBase: new URL(env.appUrl), title: { default: `${product.name}: insurance or cash, both prices for every prescription`, template: `%s | ${product.name}` }, description, openGraph: { siteName: product.name, type: "website", description, images: [{ url: "/share.png", width: 1200, height: 630, alt: "Twotill: on insurance or in cash, both prices side by side" }] }, twitter: { card: "summary_large_image" } };
export const viewport = { themeColor: "#ffffff" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${sign.variable} ${text.variable}`}><body>{children}</body></html>;
}
