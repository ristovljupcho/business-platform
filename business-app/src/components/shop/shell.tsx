"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTheme } from "next-themes";
import { ArrowUpRight, Menu, Moon, ShoppingBag, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import { useCart } from "./cart-provider";

export function ShopShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { items } = useCart();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const links = [
    { href: "/#collection", label: "Shop" },
    { href: "/#our-way", label: "Our story" },
    { href: "/admin/orders", label: "Workspace" },
  ];
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-4"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-md">
        <div className="site-container flex min-h-24 items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="Fieldwork home"
            className="flex items-center gap-2 text-2xl font-medium tracking-tight"
          >
            Fieldwork
          </Link>
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-6 text-sm md:flex"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={
                  pathname.startsWith("/admin") && link.href === "/admin/orders"
                    ? "page"
                    : undefined
                }
                className="nav-link"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={
                resolvedTheme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
            >
              {resolvedTheme === "dark" ? (
                <Sun aria-hidden="true" />
              ) : (
                <Moon aria-hidden="true" />
              )}
            </Button>
            <Button asChild variant="secondary">
              <Link href="/cart" aria-label={`Shopping bag, ${count} items`}>
                <ShoppingBag aria-hidden="true" />
                <span className="hidden sm:inline">Bag</span>
                <span className="tabular-nums">({count})</span>
              </Link>
            </Button>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  className="md:hidden"
                  variant="ghost"
                  size="icon"
                  aria-label="Open navigation"
                >
                  <Menu aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>Fieldwork</SheetTitle>
                  <SheetDescription>
                    Handmade bracelets and jewellery.
                  </SheetDescription>
                </SheetHeader>
                <nav
                  aria-label="Mobile navigation"
                  className="flex flex-col gap-4 px-4"
                >
                  {links.map((link) => (
                    <SheetClose asChild key={link.href}>
                      <Link href={link.href} className="nav-link py-2">
                        {link.label}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <main id="main-content" className="min-w-0 flex-1">
        {children}
      </main>
      <footer className="mt-12 border-t bg-secondary/50 text-foreground">
        <div className="site-container flex flex-col gap-8 py-10">
          <div className="grid gap-8 border-b border-border pb-8 sm:grid-cols-[2fr_1fr_1fr]">
            <div className="flex flex-col items-start gap-3">
              <p className="section-label text-primary">Handmade, with care</p>
              <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                Small treasures, made to mean something.
                <br />
                Bracelets and jewellery in earthy tones.
              </p>
            </div>
            <nav
              aria-label="Footer shopping"
              className="flex flex-col items-start gap-3 text-sm"
            >
              <p className="section-label text-muted-foreground">Explore</p>
              <Link className="hover:underline" href="/#collection">
                The collection
              </Link>
              <Link className="hover:underline" href="/#our-way">
                Our story
              </Link>
              <Link className="hover:underline" href="/cart">
                Your bag
              </Link>
            </nav>
            <div className="flex flex-col items-start gap-3 text-sm">
              <p className="section-label text-muted-foreground">
                Good to know
              </p>
              <p>Pay on delivery</p>
              <Link
                href="/admin/orders"
                className="flex items-center gap-1 hover:underline"
              >
                Order workspace{" "}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <Link
            href="/"
            aria-label="Fieldwork home"
            className="footer-wordmark"
          >
            Fieldwork
          </Link>
          <div className="flex flex-wrap justify-between gap-4 text-xs text-muted-foreground">
            <p>Simple. Personal. Handmade.</p>
            <p>Bracelets / Necklaces / Earrings</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
