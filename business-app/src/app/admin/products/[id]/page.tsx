import { requireAdmin } from "@/lib/auth/server";
import { ProductInventoryAdmin } from "@/components/admin/catalog-pages";

export default async function ProductInventoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await params;
  return <ProductInventoryAdmin id={Number(id)} />;
}
