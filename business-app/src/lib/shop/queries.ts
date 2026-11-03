"use client";

import { useQuery } from "@tanstack/react-query";
import { shopApi } from "@/lib/api/client";

export function useCatalog() {
  return useQuery({
    queryKey: ["catalog"],
    queryFn: async () => {
      const [products, categories, variants, images] = await Promise.all([
        shopApi.products.list(),
        shopApi.categories.list(),
        shopApi.productVariants.list(),
        shopApi.productImages.list(),
      ]);
      return { products, categories, variants, images };
    },
  });
}
