"use client";
import { useI18n } from "@/lib/i18n/provider";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, ShoppingBag } from "lucide-react";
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
import { Bag } from "./bag";
import { useCart } from "./cart-provider";
import { LanguageSelector } from "./language-selector";
import { ProfileMenu } from "./profile-menu";
import { AdminNavigation } from "@/components/admin/navigation";
import { useShopSession } from "@/lib/auth/session";
import { LoadingScreen } from "./loading-screen";

export function ShopShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { ready } = useShopSession();

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!ready) return <LoadingScreen label={t("Loading details")} />;
    return (
      <div className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-4"
        >
          {t("Skip to content")}
        </a>
        <header className="border-b bg-background">
          <div className="site-container flex min-h-16 items-center justify-between gap-4">
            <p className="text-xl font-medium tracking-tight">Fieldwork</p>
            <div className="flex items-center gap-1 sm:gap-2">
              <LanguageSelector />
              <ProfileMenu />
            </div>
          </div>
        </header>
        <div className="flex flex-1 flex-col lg:flex-row">
          <AdminNavigation />
          <main id="main-content" className="min-w-0 flex-1">
            {children}
          </main>
        </div>
      </div>
    );
  }

  return <StorefrontShell>{children}</StorefrontShell>;
}

function StorefrontShell({ children }: { children: React.ReactNode }) {
  const { t, number } = useI18n();
  const { items } = useCart();
  const count = items.reduce((total, item) => total + item.quantity, 0);

  const [open, setOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const links = [
    { href: "/#collection", label: "Shop" },
    { href: "/#our-way", label: "Our story" },
  ];
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-4"
      >
        {t("Skip to content")}
      </a>
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-md">
        <div className="site-container flex min-h-24 items-center justify-between gap-2 sm:gap-4">
          <Link
            href="/"
            aria-label={t("Fieldwork home")}
            className="flex items-center gap-2 text-xl font-medium tracking-tight sm:text-2xl"
          >
            Fieldwork
          </Link>
          <nav
            aria-label={t("Main navigation")}
            className="hidden items-center gap-6 text-sm md:flex"
          >
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="nav-link">
                {t(link.label)}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <LanguageSelector />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  className="md:hidden"
                  variant="ghost"
                  size="icon"
                  aria-label={t("Open navigation")}
                >
                  <Menu aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>Fieldwork</SheetTitle>
                  <SheetDescription>
                    {t("Handmade bracelets and jewellery.")}
                  </SheetDescription>
                </SheetHeader>
                <nav
                  aria-label={t("Mobile navigation")}
                  className="flex flex-col gap-4 px-4"
                >
                  {links.map((link) => (
                    <SheetClose asChild key={link.href}>
                      <Link href={link.href} className="nav-link py-2">
                        {t(link.label)}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
            <ProfileMenu />
            <Sheet open={cartOpen} onOpenChange={setCartOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  aria-label={t("Your bag")}
                >
                  <ShoppingBag aria-hidden="true" />
                  <span className="hidden sm:inline">{t("Bag")}</span>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                aria-describedby={undefined}
                className="min-h-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
                onClick={(event) => {
                  if (
                    event.target instanceof Element &&
                    event.target.closest("a[href]")
                  ) {
                    setCartOpen(false);
                  }
                }}
              >
                <SheetHeader className="shrink-0 border-b">
                  <SheetTitle>
                    {t("Your bag")}{" "}
                    <span className="tabular-nums">({number(count)})</span>
                  </SheetTitle>
                </SheetHeader>
                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                  <Bag compact />
                </div>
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
              <p className="section-label text-primary">
                {t("Handmade, with care")}
              </p>
              <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                {t("Small treasures, made to mean something.")}
                <br />
                {t("Bracelets and jewellery in earthy tones.")}
              </p>
            </div>
            <nav
              aria-label={t("Footer shopping")}
              className="flex flex-col items-start gap-3 text-sm"
            >
              <p className="section-label text-muted-foreground">
                {t("Explore")}
              </p>
              <Link className="hover:underline" href="/#collection">
                {t("The collection")}
              </Link>
              <Link className="hover:underline" href="/#our-way">
                {t("Our story")}
              </Link>
              <Link className="hover:underline" href="/cart">
                {t("Your bag")}
              </Link>
            </nav>
            <div className="flex flex-col items-start gap-3 text-sm">
              <p className="section-label text-muted-foreground">
                {t("Good to know")}
              </p>
              <p>{t("Pay on delivery")}</p>
            </div>
          </div>
          <Link
            href="/"
            aria-label={t("Fieldwork home")}
            className="footer-wordmark"
          >
            Fieldwork
          </Link>
          <div className="flex flex-wrap justify-between gap-4 text-xs text-muted-foreground">
            <p>{t("Simple. Personal. Handmade.")}</p>
            <p>{t("Bracelets / Necklaces / Earrings")}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
