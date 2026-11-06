"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { CartProvider } from "@/components/shop/cart-provider";
import { LanguageProvider, useI18n } from "@/lib/i18n/provider";

let mockStartup: Promise<unknown> | undefined;

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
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
    return (
      <div
        role="status"
        aria-label={t("Loading shop")}
        className="site-container flex flex-col gap-8 py-8"
      >
        <Skeleton className="h-16 w-full" />
        <div className="grid gap-8 md:grid-cols-2">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <CartProvider>{children}</CartProvider>
        <Toaster position="bottom-right" />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
