import { Orders } from "@/components/shop/orders";

import { requireAdmin } from "@/lib/auth/server";

export default async function AdminPage() {
  await requireAdmin();

  return <Orders />;
}
