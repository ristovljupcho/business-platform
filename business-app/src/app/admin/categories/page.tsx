import { CategoriesAdmin } from "@/components/admin/catalog-pages";

import { requireAdmin } from "@/lib/auth/server";

export default async function CategoriesPage() {
  await requireAdmin();

  return <CategoriesAdmin />;
}
