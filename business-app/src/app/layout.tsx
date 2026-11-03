import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";
import { ShopShell } from "@/components/shop/shell";

export const metadata: Metadata = {
  title: {
    default: "Fieldwork — Handmade jewellery",
    template: "%s | Fieldwork",
  },
  description:
    "Handmade bracelets and jewellery in earthy tones. Explore the collection and pay on delivery.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <Providers>
          <ShopShell>{children}</ShopShell>
        </Providers>
      </body>
    </html>
  );
}
