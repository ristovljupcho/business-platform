import { ProductInventoryAdmin } from "@/components/admin/catalog-pages";

export default async function ProductInventoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductInventoryAdmin id={Number(id)} />;
}
