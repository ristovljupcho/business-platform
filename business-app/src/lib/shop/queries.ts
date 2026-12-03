"use client";

import { useQuery } from "@tanstack/react-query";
import { shopApi } from "@/lib/api/client";
import { shopMocking } from "@/lib/auth/config";
import { useShopSession } from "@/lib/auth/session";

async function loadFullCatalog(api: typeof shopApi) {
  const [products, categories, variants, images] = await Promise.all([
    api.products.list(),
    api.categories.list(),
    api.productVariants.list(),
    api.productImages.list(),
  ]);

  return { products, categories, variants, images };
}

export function useCatalog() {
  return useQuery({
    queryKey: ["catalog"],
    queryFn: shopMocking ? () => loadFullCatalog(shopApi) : shopApi.catalog,
  });
}

export function useAdminCatalog() {
  const { api, ready } = useShopSession();
  return useQuery({
    queryKey: ["admin", "catalog"],
    queryFn: () => loadFullCatalog(api),
    enabled: ready,
  });
}
