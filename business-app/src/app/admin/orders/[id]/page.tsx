import { requireAdmin } from "@/lib/auth/server";
import { OrderDetail } from "@/components/shop/order-detail";
export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await params;
  return <OrderDetail id={Number(id)} />;
}
