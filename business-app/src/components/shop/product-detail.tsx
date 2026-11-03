"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShoppingBag, Banknote } from "lucide-react";
import { toast } from "sonner";
import { useCatalog } from "@/lib/shop/queries";
import { availableVariants, money, productPhoto } from "@/lib/shop/model";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/reui/badge";
import { useCart } from "./cart-provider";
import {
  DetailSkeleton,
  EmptyState,
  ErrorState,
  ProductPhoto,
  Quantity,
} from "./common";
import type {
  ProductResponse,
  ProductVariantResponse,
  ProductImageResponse,
} from "@/lib/api/types";

export function ProductDetail({ slug }: { slug: string }) {
  const catalog = useCatalog();
  const data = catalog.data;
  const product = data?.products.find(
    (product) => product.slug === slug && product.status === "ACTIVE",
  );
  return (
    <div className="site-container flex flex-col gap-8 py-10">
      <Link
        href="/#collection"
        className="nav-link flex w-fit items-center gap-2 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to the collection
      </Link>
      {catalog.isPending ? (
        <DetailSkeleton />
      ) : catalog.error ? (
        <ErrorState error={catalog.error} retry={() => catalog.refetch()} />
      ) : !product ? (
        <EmptyState
          title="Piece not found"
          description="This piece is no longer in our current collection."
        />
      ) : (
        <ProductDetails
          key={product.id}
          product={product}
          variants={availableVariants(product, data!.variants)}
          images={data!.images}
          category={
            data!.categories.find(
              (category) => category.id === product.categoryId,
            )?.name
          }
        />
      )}
    </div>
  );
}

function ProductDetails({
  product,
  variants,
  images,
  category,
}: {
  product: ProductResponse;
  variants: ProductVariantResponse[];
  images: ProductImageResponse[];
  category?: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<number | undefined>(
    variants.find((variant) => variant.stockQuantity > 0)?.id ??
      variants[0]?.id,
  );
  const [quantity, setQuantity] = useState(1);
  const { items, change } = useCart();
  const variant = variants.find((variant) => variant.id === selected);
  const inBag =
    items.find((item) => item.variantId === selected)?.quantity ?? 0;
  const remaining = Math.max(0, (variant?.stockQuantity ?? 0) - inBag);
  function add() {
    if (!variant) return;
    try {
      change(variant.id, inBag + quantity, variant.stockQuantity);
      toast.success("Added to your bag", {
        description: product.name,
        action: { label: "View bag", onClick: () => router.push("/cart") },
      });
    } catch (error) {
      toast.error((error as Error).message);
    }
  }
  return (
    <div className="grid min-w-0 items-start gap-8 md:grid-cols-[1.15fr_1fr] lg:gap-16">
      <div className="flex flex-col gap-3">
        <Card>
          <CardContent>
            <ProductPhoto
              product={product}
              images={images}
              variantId={selected}
              className="aspect-[4/5]"
              priority
            />
          </CardContent>
        </Card>
        {productPhoto(product, images, selected).sample && (
          <p className="text-xs text-muted-foreground">
            AI-generated sample imagery. Colours and details are described in
            the selected option.
          </p>
        )}
      </div>
      <div className="flex min-w-0 flex-col items-start gap-6 py-4 md:sticky md:top-28">
        <div className="flex w-full flex-col gap-3 border-b pb-6">
          <p className="section-label text-primary">
            {category ?? "Handmade jewellery"}
          </p>
          <h1 className="page-heading">{product.name}</h1>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {variant ? money(variant.price) : "Coming soon"}
          </p>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
          {product.description || "A little treasure for your everyday."}
        </p>
        <fieldset className="flex w-full flex-col gap-3">
          <legend className="mb-3 text-sm font-medium">
            Choose your option
          </legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((option) => (
              <Button
                key={option.id}
                type="button"
                variant={selected === option.id ? "default" : "outline"}
                aria-pressed={selected === option.id}
                disabled={option.stockQuantity === 0}
                onClick={() => {
                  setSelected(option.id);
                  setQuantity(1);
                }}
              >
                {[option.size, option.color].filter(Boolean).join(" / ") ||
                  "Standard"}
                {option.stockQuantity === 0 ? " — sold out" : ""}
              </Button>
            ))}
          </div>
        </fieldset>
        {variant && (
          <div className="flex flex-col gap-2">
            <Badge
              variant={
                variant.stockQuantity > 0 ? "success-light" : "warning-light"
              }
            >
              {variant.stockQuantity > 0
                ? `${variant.stockQuantity} available`
                : "Out of stock"}
            </Badge>
            <p className="text-xs text-muted-foreground">
              SKU: {variant.sku}
              {inBag > 0 ? ` / ${inBag} already in your bag` : ""}
            </p>
          </div>
        )}
        <div className="flex w-full flex-wrap items-center gap-3 border-y py-6">
          <Quantity
            value={quantity}
            max={Math.min(remaining, 100000)}
            label={product.name}
            onChange={setQuantity}
            disabled={remaining === 0}
          />
          <Button
            type="button"
            size="lg"
            className="min-w-48 flex-1"
            disabled={!variant || remaining < quantity}
            onClick={add}
          >
            <ShoppingBag aria-hidden="true" />
            {remaining === 0 ? "Unavailable" : "Add to bag"}
          </Button>
        </div>
        <div className="flex items-center gap-2 border-t pt-5 text-sm text-muted-foreground">
          <Banknote className="size-4 shrink-0" aria-hidden="true" />
          Cash on delivery. No card details needed.
        </div>
        <Button asChild variant="link">
          <Link href="/cart">
            View your bag
            <ShoppingBag aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
