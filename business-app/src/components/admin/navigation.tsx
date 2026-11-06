"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Package,
  Tags,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

export function AdminNavigation() {
  const pathname = usePathname();
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  return (
    // Sidebar width uses the explicit 200ms linear exception in ReUI's motion rules.
    <aside
      className={`border-b bg-background p-3 lg:shrink-0 lg:border-b-0 lg:border-r lg:transition-[width] lg:duration-200 lg:ease-linear motion-reduce:transition-none ${collapsed ? "lg:w-16" : "lg:w-52"}`}
    >
      <div className="flex flex-col gap-3 lg:sticky lg:top-4">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="hidden justify-start lg:inline-flex lg:w-full"
          aria-label={t(
            collapsed ? "Expand navigation" : "Collapse navigation",
          )}
          title={t(collapsed ? "Expand navigation" : "Collapse navigation")}
          aria-expanded={!collapsed}
          aria-controls="admin-navigation"
          onClick={() => setCollapsed((current) => !current)}
        >
          {collapsed ? (
            <ChevronRight aria-hidden="true" />
          ) : (
            <ChevronLeft aria-hidden="true" />
          )}
        </Button>
        <nav
          id="admin-navigation"
          aria-label={t("Admin navigation")}
          className="flex flex-wrap gap-2 overflow-hidden lg:flex-col"
        >
          {[
            { href: "/admin/orders", label: "Orders", icon: ClipboardList },
            { href: "/admin/products", label: "Products", icon: Package },
            { href: "/admin/categories", label: "Categories", icon: Tags },
          ].map(({ href, label, icon: Icon }) => {
            const active =
              pathname === href ||
              pathname.startsWith(`${href}/`) ||
              (href === "/admin/orders" && pathname === "/admin");
            return (
              <Button
                key={href}
                asChild
                size="sm"
                variant={active ? "secondary" : "ghost"}
                className="justify-start overflow-hidden lg:w-full"
              >
                <Link
                  href={href}
                  aria-label={t(label)}
                  title={collapsed ? t(label) : undefined}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className={`whitespace-nowrap transition-opacity duration-150 motion-reduce:duration-100 ${collapsed ? "lg:opacity-0" : "opacity-100"}`}
                  >
                    {t(label)}
                  </span>
                </Link>
              </Button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
