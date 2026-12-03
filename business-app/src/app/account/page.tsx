import { Account } from "@/components/shop/account";
import { requireShopSession } from "@/lib/auth/server";

export default async function AccountPage() {
  await requireShopSession();

  return <Account />;
}
