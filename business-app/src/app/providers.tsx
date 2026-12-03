"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { LoadingScreen } from "@/components/shop/loading-screen";
import { CartProvider } from "@/components/shop/cart-provider";
import { LanguageProvider, useI18n } from "@/lib/i18n/provider";
import { useShopProfile } from "@/lib/auth/session";

let mockStartup: Promise<unknown> | undefined;

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <LanguageProvider>
        <DataProviders>{children}</DataProviders>
      </LanguageProvider>
    </ThemeProvider>
  );
}

function DataProviders({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [queryClient] = useState(() => new QueryClient());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    async function initialize() {
      if (
        typeof window !== "undefined" &&
        process.env.NODE_ENV === "development" &&
        process.env.NEXT_PUBLIC_API_MOCKING === "enabled"
      ) {
        mockStartup ??= import("@/mocks/browser").then(({ worker }) =>
          worker.start({ onUnhandledFrame: "bypass" }),
        );
        await mockStartup;
      }
      if (active) setReady(true);
    }
    initialize().catch((cause) => {
      if (active) setError(String(cause));
    });

    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <p role="alert" className="p-8">
        {t("Unable to start the app")}: {error}
      </p>
    );
  }
  if (!ready) {
    return <LoadingScreen label={t("Loading shop")} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ShopProfileSync />
      <TooltipProvider>
        <CartProvider>{children}</CartProvider>
        <Toaster position="bottom-right" />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

function ShopProfileSync() {
  useShopProfile();

  return null;
}
