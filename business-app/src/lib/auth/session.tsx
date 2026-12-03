"use client";

import { useAuth, useClerk } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { createShopApi, shopApi, ApiError } from "@/lib/api/client";

const ShopSession = createContext({
  api: shopApi,
  ready: true,
  signedIn: false,
  signOut: undefined as (() => Promise<unknown>) | undefined,
});

export function ClerkShopSession({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, sessionId, getToken } = useAuth();
  const clerk = useClerk();
  const api = useMemo(
    () =>
      isSignedIn
        ? createShopApi(async () => {
            const token = await getToken();
            if (!token) throw new ApiError(401, "Your session has expired.");

            return token;
          })
        : shopApi,
    [getToken, isSignedIn],
  );

  return (
    <ShopSession.Provider
      key={sessionId ?? "guest"}
      value={{
        api,
        ready: isLoaded,
        signedIn: Boolean(isSignedIn),
        signOut: () => clerk.signOut({ redirectUrl: "/" }),
      }}
    >
      {children}
    </ShopSession.Provider>
  );
}

export function useShopSession() {
  return useContext(ShopSession);
}

export function useShopProfile() {
  const { api, ready, signedIn } = useShopSession();

  return useQuery({
    queryKey: ["account", "profile"],
    queryFn: async () => {
      await api.ensureAccount();

      return true;
    },
    enabled: ready && signedIn,
    staleTime: Infinity,
  });
}
