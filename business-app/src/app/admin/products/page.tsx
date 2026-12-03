import { ProductsAdmin } from "@/components/admin/catalog-pages";

import { requireAdmin } from "@/lib/auth/server";

export default async function ProductsPage() {
  await requireAdmin();

  return <ProductsAdmin />;
}
