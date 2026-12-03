"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CatalogManager } from "./catalog-manager";
import { EmptyState, ErrorState } from "@/components/shop/common";
import { useShopSession } from "@/lib/auth/session";
import * as schemas from "@/lib/api/schemas";
import { useI18n } from "@/lib/i18n/provider";
import type { AdminField } from "@/lib/shop/admin-form";

const categoryFields: AdminField[] = [
  { key: "name", label: "Name" },
  { key: "slug", label: "Slug" },
];
const variantFields: AdminField[] = [
  { key: "sku", label: "SKU" },
  { key: "size", label: "Size" },
  { key: "color", label: "Color" },
  { key: "price", label: "Price (MKD)", type: "number", defaultValue: "0" },
  { key: "stockQuantity", label: "Stock", type: "number", defaultValue: "0" },
  {
    key: "active",
    label: "Available for sale",
    type: "boolean",
    defaultValue: "true",
  },
];

export function CategoriesAdmin() {
  const { api } = useShopSession();
  return (
    <div className="site-container py-8">
      <CatalogManager
        title="Categories"
        singular="category"
        queryKey={["admin", "categories"]}
        fields={categoryFields}
        api={api.categories}
        createSchema={schemas.CreateCategoryRequestSchema}
        updateSchema={schemas.UpdateCategoryRequestSchema}
      />
    </div>
  );
}

export function ProductsAdmin() {
  const { api } = useShopSession();
  const { t } = useI18n();
  const categories = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: api.categories.list,
  });
  const fields = useMemo<AdminField[]>(
    () => [
      { key: "name", label: "Name" },
      { key: "slug", label: "Slug" },
      {
        key: "description",
        label: "Description",
        type: "textarea",
        nullable: true,
        defaultValue: "",
        table: false,
      },
      {
        key: "status",
        label: "Status",
        type: "select",
        defaultValue: "DRAFT",
        options: [
          { value: "DRAFT", label: "Draft" },
          { value: "ACTIVE", label: "Active" },
          { value: "ARCHIVED", label: "Archived" },
        ],
      },
      {
        key: "categoryId",
        label: "Category",
        type: "select",
        numeric: true,
        nullable: true,
        options: [
          { value: "none", label: "No category" },
          ...(categories.data ?? []).map((category) => ({
            value: String(category.id),
            label: category.name,
          })),
        ],
      },
    ],
    [categories.data],
  );
  return (
    <div className="site-container py-8">
      {categories.isPending ? (
        <Skeleton
          aria-label={t("Loading categories")}
          className="h-64 w-full"
        />
      ) : categories.error ? (
        <ErrorState
          error={categories.error}
          retry={() => categories.refetch()}
        />
      ) : (
        <CatalogManager
          title="Products"
          singular="product"
          queryKey={["admin", "products"]}
          fields={fields}
          api={api.products}
          createSchema={schemas.CreateProductRequestSchema}
          updateSchema={schemas.UpdateProductRequestSchema}
          actions={(product) => (
            <Button asChild size="sm" variant="outline">
              <Link href={`/admin/products/${product.id}`}>
                <Settings2 aria-hidden="true" />
                {t("Options & images")}
              </Link>
            </Button>
          )}
        />
      )}
    </div>
  );
}

export function ProductInventoryAdmin({ id }: { id: number }) {
  const { api } = useShopSession();
  const { t } = useI18n();
  const product = useQuery({
    queryKey: ["admin", "product", String(id)],
    queryFn: () => api.products.get(id),
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: false,
  });
  return (
    <div className="site-container flex flex-col gap-8 py-8">
      <Link
        href="/admin/products"
        className="nav-link flex w-fit items-center gap-2 text-sm"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t("All products")}
      </Link>
      {!Number.isSafeInteger(id) || id < 1 ? (
        <EmptyState
          title="Product not found"
          description="Choose a product from the list."
          action="All products"
          href="/admin/products"
        />
      ) : product.isPending ? (
        <Skeleton aria-label={t("Loading product")} className="h-64 w-full" />
      ) : product.error ? (
        <ErrorState error={product.error} retry={() => product.refetch()} />
      ) : (
        <>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t(product.data.name)}
          </h1>
          <ProductInventory key={product.data.id} id={product.data.id} />
        </>
      )}
    </div>
  );
}

function ProductInventory({ id }: { id: number }) {
  const { api } = useShopSession();
  const { t } = useI18n();
  const variants = useQuery({
    queryKey: ["admin", "variant-options", String(id)],
    queryFn: async () =>
      (await api.productVariants.list()).filter(
        (variant) => variant.productId === id,
      ),
  });
  const variantApi = useMemo(
    () => ({
      ...api.productVariants,
      list: async () =>
        (await api.productVariants.list()).filter(
          (variant) => variant.productId === id,
        ),
    }),
    [api.productVariants, id],
  );
  const imageApi = useMemo(
    () => ({
      ...api.productImages,
      list: async () =>
        (await api.productImages.list()).filter(
          (image) => image.productId === id,
        ),
    }),
    [api.productImages, id],
  );
  const imageFields = useMemo<AdminField[]>(
    () => [
      { key: "url", label: "Image URL" },
      { key: "altText", label: "Image description" },
      {
        key: "sortOrder",
        label: "Display order",
        type: "number",
        defaultValue: "0",
      },
      {
        key: "variantId",
        label: "Product option",
        type: "select",
        numeric: true,
        nullable: true,
        options: [
          { value: "none", label: "All options" },
          ...(variants.data ?? []).map((variant) => ({
            value: String(variant.id),
            label: variant.sku,
          })),
        ],
      },
    ],
    [variants.data],
  );
  return (
    <>
      <CatalogManager
        title="Product options"
        headingLevel={2}
        singular="option"
        queryKey={["admin", "variants", String(id)]}
        fields={variantFields}
        api={variantApi}
        createSchema={schemas.CreateProductVariantRequestSchema}
        updateSchema={schemas.UpdateProductVariantRequestSchema}
        createContext={{ productId: id }}
      />
      {variants.isPending ? (
        <Skeleton aria-label={t("Loading options…")} className="h-40 w-full" />
      ) : variants.error ? (
        <ErrorState error={variants.error} retry={() => variants.refetch()} />
      ) : (
        <CatalogManager
          title="Product images"
          headingLevel={2}
          singular="image"
          queryKey={["admin", "images", String(id)]}
          fields={imageFields}
          api={imageApi}
          createSchema={schemas.CreateProductImageRequestSchema}
          updateSchema={schemas.UpdateProductImageRequestSchema}
          createContext={{ productId: id }}
        />
      )}
    </>
  );
}
