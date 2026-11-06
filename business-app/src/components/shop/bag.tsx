"use client";
import { useI18n } from "@/lib/i18n/provider";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Banknote, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useCatalog } from "@/lib/shop/queries";
import { subtotal } from "@/lib/shop/model";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Alert, AlertTitle, AlertDescription } from "@/components/reui/alert";
import { useCart } from "./cart-provider";
import {
  DetailSkeleton,
  EmptyState,
  ErrorState,
  ProductPhoto,
  Quantity,
} from "./common";

export function useBag() {
  const catalog = useCatalog();
  const cart = useCart();
  const lines = cart.items.map((item) => {
    const variant = catalog.data?.variants.find(
      (variant) => variant.id === item.variantId,
    );
    const product = catalog.data?.products.find(
      (product) => product.id === variant?.productId,
    );
    return { ...item, variant, product };
  });
  const invalid = lines.some(
    (line) =>
      !line.variant?.active ||
      line.product?.status !== "ACTIVE" ||
      line.quantity > line.variant.stockQuantity,
  );
  const total = subtotal(
    lines.map((line) => ({
      quantity: line.quantity,
      price: line.variant?.price ?? 0,
    })),
  );
  return { catalog, cart, lines, invalid, total };
}

export function BagSummary({ checkout = false }: { checkout?: boolean }) {
  const { t, money, option } = useI18n();

  const { lines, total, invalid } = useBag();
  return (
    <Card className="lg:sticky lg:top-28">
      <CardHeader>
        <CardTitle>{t("Order summary")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {checkout && (
          <div className="flex flex-col gap-3 border-b pb-4">
            {lines.map((line) => (
              <div
                key={line.variantId}
                className="flex justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <p>{t(line.product?.name ?? "Unavailable piece")}</p>
                  <p className="text-xs text-muted-foreground">
                    {option([line.variant?.size, line.variant?.color]) ||
                      t("Standard")}{" "}
                    {t("/ Qty")} {line.quantity}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums">
                  {money((line.variant?.price ?? 0) * line.quantity)}
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="flex justify-between gap-4">
          <span className="text-muted-foreground">{t("Subtotal")}</span>
          <span className="font-medium tabular-nums">{money(total)}</span>
        </div>
        <div className="flex justify-between gap-4 text-xs text-muted-foreground">
          <span>{t("Delivery")}</span>
          <span>{t("Confirmed with your order")}</span>
        </div>
        <p className="border-t pt-4 text-xs leading-relaxed text-muted-foreground">
          {t(
            "Final prices and delivery charges are confirmed when your order is placed.",
          )}
        </p>
        {!checkout && (
          <Button asChild={!invalid} disabled={invalid} size="lg">
            {invalid ? (
              <span>{t("Update your bag first")}</span>
            ) : (
              <Link href="/checkout">
                {t("Continue to checkout")}
                <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </Button>
        )}
      </CardContent>
      <CardFooter>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Banknote className="size-4" aria-hidden="true" />
          {t("Pay cash on delivery")}
        </p>
      </CardFooter>
    </Card>
  );
}

export function Bag() {
  const { t, money, option } = useI18n();

  const { catalog, cart, lines, invalid } = useBag();
  return (
    <div className="site-container flex flex-col gap-8 py-10">
      <Link
        href="/#collection"
        className="nav-link flex w-fit items-center gap-2"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("Keep exploring")}
      </Link>
      <div className="flex flex-col gap-3 border-b pb-6">
        <p className="section-label text-primary">{t("01 / Shopping bag")}</p>
        <h1 className="page-heading">{t("Good choices.")}</h1>
      </div>
      {catalog.isPending ? (
        <DetailSkeleton />
      ) : catalog.error ? (
        <ErrorState error={catalog.error} retry={() => catalog.refetch()} />
      ) : lines.length === 0 ? (
        <EmptyState
          title={t("Room for a new favorite")}
          description={t(
            "Your bag is empty. Find something that feels like you.",
          )}
        />
      ) : (
        <>
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="flex min-w-0 flex-col gap-4">
              {invalid && (
                <Alert variant="warning" role="alert">
                  <AlertTitle>
                    {t("Your bag needs a little attention")}
                  </AlertTitle>
                  <AlertDescription>
                    {t(
                      "A piece is unavailable or its stock changed. Adjust the quantity or remove it before checking out.",
                    )}
                  </AlertDescription>
                </Alert>
              )}
              <Card>
                <CardContent className="flex flex-col divide-y">
                  {lines.map(({ variantId, variant, product, quantity }) => (
                    <div
                      key={variantId}
                      className="flex min-w-0 gap-4 py-5 first:pt-0 last:pb-0"
                    >
                      {product && (
                        <Link
                          href={`/products/${product.slug}`}
                          className="w-20 shrink-0 sm:w-28"
                          aria-label={t("View {value0}", {
                            value0: t(String(product.name)),
                          })}
                        >
                          <ProductPhoto
                            product={product}
                            images={catalog.data!.images}
                            variantId={variantId}
                            className="aspect-[4/5]"
                          />
                        </Link>
                      )}
                      <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
                        <div className="flex w-full items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-col gap-1">
                            <h2 className="font-medium">
                              {product ? (
                                <Link
                                  href={`/products/${product.slug}`}
                                  className="hover:underline"
                                >
                                  {t(product.name)}
                                </Link>
                              ) : (
                                t("Unavailable piece")
                              )}
                            </h2>
                            <p className="text-xs text-muted-foreground">
                              {option([variant?.size, variant?.color]) ||
                                t("Standard")}
                            </p>
                            <p className="text-sm tabular-nums">
                              {variant
                                ? money(variant.price)
                                : t("Price unavailable")}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t("Remove {value0}", {
                              value0: t(
                                String(product?.name ?? "unavailable piece"),
                              ),
                            })}
                            onClick={() =>
                              cart.change(
                                variantId,
                                0,
                                variant?.stockQuantity ?? 0,
                              )
                            }
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </div>
                        {variant && (
                          <Quantity
                            value={quantity}
                            max={Math.min(variant.stockQuantity, 100000)}
                            label={product?.name ?? "piece"}
                            onChange={(next) => {
                              try {
                                cart.change(
                                  variantId,
                                  next,
                                  variant.stockQuantity,
                                );
                              } catch (error) {
                                toast.error(t((error as Error).message));
                              }
                            }}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
            <BagSummary />
          </div>
        </>
      )}
    </div>
  );
}
