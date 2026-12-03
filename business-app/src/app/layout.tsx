import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";
import { ShopShell } from "@/components/shop/shell";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkEnabled } from "@/lib/auth/config";
import { ClerkShopSession } from "@/lib/auth/session";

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
  const content = (
    <Providers>
      <ShopShell>{children}</ShopShell>
    </Providers>
  );

  return (
    <html
      lang="en"
      className="h-full antialiased"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="min-h-full">
        {clerkEnabled ? (
          <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up">
            <ClerkShopSession>{content}</ClerkShopSession>
          </ClerkProvider>
        ) : (
          content
        )}
      </body>
    </html>
  );
}
