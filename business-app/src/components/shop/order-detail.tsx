"use client";
import { useI18n } from "@/lib/i18n/provider";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Trash2 } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { useShopSession } from "@/lib/auth/session";
import { localizedError } from "@/lib/i18n/errors";
import type {
  ShopOrderResponse,
  UpdateShopOrderRequest,
} from "@/lib/api/types";
import { UpdateShopOrderRequestSchema } from "@/lib/api/schemas";
import { orderActions } from "@/lib/shop/model";
import { useAdminCatalog } from "@/lib/shop/queries";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Frame,
  FrameHeader,
  FrameTitle,
  FramePanel,
} from "@/components/reui/frame";
import { Alert, AlertTitle, AlertDescription } from "@/components/reui/alert";
import {
  DetailSkeleton,
  EmptyState,
  ErrorState,
  OrderBadge,
  Quantity,
} from "./common";

export function OrderDetail({ id }: { id: number }) {
  const { api } = useShopSession();
  const { t } = useI18n();

  const order = useQuery({
    queryKey: ["order", id],
    queryFn: () => api.shopOrders.get(id),
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: false,
  });
  return (
    <div className="site-container flex flex-col gap-8 py-10">
      <Link
        href="/admin/orders"
        className="nav-link flex w-fit items-center gap-2"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("All orders")}
      </Link>
      {!Number.isSafeInteger(id) || id < 1 ? (
        <EmptyState
          title={t("Order not found")}
          description={t("Choose an order from your workspace.")}
          action={t("View orders")}
          href="/admin/orders"
        />
      ) : order.isPending ? (
        <DetailSkeleton />
      ) : order.error ? (
        <ErrorState error={order.error} retry={() => order.refetch()} />
      ) : (
        <OrderEditor
          key={`${order.data.id}-${order.data.version}`}
          order={order.data}
        />
      )}
    </div>
  );
}

function OrderEditor({ order }: { order: ShopOrderResponse }) {
  const { api } = useShopSession();
  const { t, money, option, language } = useI18n();

  const catalog = useAdminCatalog();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [notes, setNotes] = useState(order.notes ?? "");
  const [items, setItems] = useState(
    order.items.map(({ variantId, quantity }) => ({ variantId, quantity })),
  );
  const [confirm, setConfirm] = useState<"cancel" | "archive" | null>(null);
  const [newVariant, setNewVariant] = useState("");
  const allowed = orderActions(order);
  const itemsChanged =
    JSON.stringify(items) !==
    JSON.stringify(
      order.items.map(({ variantId, quantity }) => ({ variantId, quantity })),
    );
  const mutation = useMutation({
    mutationFn: async (request: UpdateShopOrderRequest | "archive") => {
      if (request === "archive") {
        await api.shopOrders.delete(order.id);
        return null;
      }
      return api.shopOrders.update(
        order.id,
        UpdateShopOrderRequestSchema.parse(request),
      );
    },
    onSuccess: (updated) => {
      setConfirm(null);
      queryClient.invalidateQueries();
      if (!updated) router.push("/admin/orders");
      else queryClient.setQueryData(["order", order.id], updated);
      toast.success(t(updated ? "Order updated" : "Order archived"));
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        queryClient.invalidateQueries();
        toast.error(t("Review the latest order"), {
          description: localizedError(error, language),
        });
      }
    },
  });
  const pending = mutation.isPending;
  function update(
    changes: Partial<UpdateShopOrderRequest> = {},
    saveItems = false,
  ) {
    mutation.mutate({
      status: order.status,
      paymentStatus: order.paymentStatus,
      notes: notes || null,
      version: order.version,
      ...(saveItems ? { items } : {}),
      ...changes,
    });
  }
  const unusedVariants =
    catalog.data?.variants.filter(
      (variant) =>
        variant.active &&
        variant.stockQuantity > 0 &&
        catalog.data.products.some(
          (product) =>
            product.id === variant.productId && product.status === "ACTIVE",
        ) &&
        !items.some((item) => item.variantId === variant.id),
    ) ?? [];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="page-heading">
              {t("Order #")}
              {order.id}
            </h1>
            <OrderBadge status={order.status} />
          </div>
          <p className="break-all text-xs text-muted-foreground">
            {order.orderNumber}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {allowed.confirm && (
            <Button
              type="button"
              size="sm"
              disabled={pending || itemsChanged}
              onClick={() => update({ status: "CONFIRMED" })}
            >
              {t("Confirm order")}
            </Button>
          )}
          {allowed.complete && (
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() => update({ status: "COMPLETED" })}
            >
              {t("Complete order")}
            </Button>
          )}
          {allowed.pay && (
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() => update({ paymentStatus: "PAID" })}
            >
              {t("Mark paid")}
            </Button>
          )}
          {allowed.cancel && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => setConfirm("cancel")}
            >
              {t("Cancel order")}
            </Button>
          )}
          {allowed.archive && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => setConfirm("archive")}
            >
              {t("Archive")}
            </Button>
          )}
        </div>
      </div>
      {mutation.error && (
        <ErrorState
          error={mutation.error}
          retry={() =>
            queryClient.invalidateQueries({ queryKey: ["order", order.id] })
          }
        />
      )}
      {itemsChanged && (
        <Alert variant="info">
          <AlertTitle>{t("Save item changes first")}</AlertTitle>
          <AlertDescription>
            {t("Review and save quantities before changing the order status.")}
          </AlertDescription>
        </Alert>
      )}
      <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[1.7fr_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          <Frame spacing="default">
            <FrameHeader>
              <FrameTitle>{t("Order items")}</FrameTitle>
            </FrameHeader>
            <FramePanel>
              <div className="flex flex-col gap-4">
                {items.map((item) => {
                  const snapshot = order.items.find(
                    (old) => old.variantId === item.variantId,
                  );
                  const variant = catalog.data?.variants.find(
                    (variant) => variant.id === item.variantId,
                  );
                  const product = catalog.data?.products.find(
                    (product) => product.id === variant?.productId,
                  );
                  const name =
                    snapshot?.productName ??
                    product?.name ??
                    t("Variant {value0}", {
                      value0: t(String(item.variantId)),
                    });
                  return (
                    <div
                      key={item.variantId}
                      className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 last:border-0 last:pb-0"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <p className="font-medium">{t(name)}</p>
                        <p className="text-xs text-muted-foreground">
                          {option(
                            snapshot?.variantDescription?.split(" / ") ?? [
                              variant?.size,
                              variant?.color,
                            ],
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {snapshot?.sku ?? variant?.sku}
                        </p>
                        <p className="text-sm tabular-nums">
                          {money(
                            snapshot?.unitPrice ?? variant?.price ?? 0,
                            order.currency,
                          )}{" "}
                          {t("each")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {allowed.editItems ? (
                          <>
                            <Quantity
                              value={item.quantity}
                              max={Math.min(
                                100000,
                                (variant?.stockQuantity ?? 0) +
                                  (snapshot?.quantity ?? 0),
                              )}
                              disabled={pending || !catalog.data}
                              label={name}
                              onChange={(quantity) =>
                                setItems(
                                  items.map((current) =>
                                    current.variantId === item.variantId
                                      ? { ...current, quantity }
                                      : current,
                                  ),
                                )
                              }
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              disabled={pending || items.length === 1}
                              aria-label={t("Remove {name} from order", {
                                name: t(String(name)),
                              })}
                              onClick={() =>
                                setItems(
                                  items.filter(
                                    (current) =>
                                      current.variantId !== item.variantId,
                                  ),
                                )
                              }
                            >
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </>
                        ) : (
                          <span className="text-sm tabular-nums">
                            {t("Qty")}
                            {item.quantity}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {allowed.editItems && (
                  <div className="flex flex-col gap-3 border-t pt-4">
                    {catalog.error ? (
                      <ErrorState
                        error={catalog.error}
                        retry={() => catalog.refetch()}
                      />
                    ) : (
                      <>
                        <Label htmlFor="add-order-variant">
                          {t("Add a piece")}
                        </Label>
                        <div className="flex flex-wrap gap-2">
                          <Select
                            value={newVariant}
                            onValueChange={setNewVariant}
                            disabled={
                              pending ||
                              catalog.isPending ||
                              unusedVariants.length === 0
                            }
                          >
                            <SelectTrigger
                              id="add-order-variant"
                              className="min-w-0 flex-1"
                            >
                              <SelectValue
                                placeholder={
                                  catalog.isPending
                                    ? t("Loading options…")
                                    : unusedVariants.length
                                      ? t("Choose an available variant")
                                      : t("No more available variants")
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {unusedVariants.map((variant) => (
                                <SelectItem
                                  key={variant.id}
                                  value={String(variant.id)}
                                >
                                  {variant.sku}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={
                              !newVariant || pending || items.length >= 100
                            }
                            onClick={() => {
                              setItems([
                                ...items,
                                { variantId: Number(newVariant), quantity: 1 },
                              ]);
                              setNewVariant("");
                            }}
                          >
                            {t("Add piece")}
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </FramePanel>
          </Frame>
          <Frame spacing="default">
            <FrameHeader>
              <FrameTitle>{t("Order notes")}</FrameTitle>
            </FrameHeader>
            <FramePanel>
              <div className="flex flex-col gap-3">
                <Label htmlFor="order-notes">{t("Notes")}</Label>
                <Textarea
                  id="order-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  maxLength={2000}
                  disabled={pending}
                />
                <Button
                  type="button"
                  size="sm"
                  className="self-start"
                  disabled={
                    pending || (!itemsChanged && notes === (order.notes ?? ""))
                  }
                  onClick={() => update({}, allowed.editItems && itemsChanged)}
                >
                  {pending ? t("Saving…") : t("Save changes")}
                </Button>
                <p className="text-xs text-muted-foreground">
                  {t("Existing items keep their original prices.")}
                </p>
              </div>
            </FramePanel>
          </Frame>
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Frame spacing="default">
            <FrameHeader>
              <FrameTitle>{t("Delivery")}</FrameTitle>
            </FrameHeader>
            <FramePanel>
              <address className="flex flex-col gap-2 text-sm not-italic">
                <p className="font-medium">{order.recipientName}</p>
                <p>
                  {order.addressLine1}
                  {order.addressLine2 ? `, ${order.addressLine2}` : ""}
                </p>
                <p>
                  {order.postalCode} {order.city}, {order.country}
                </p>
                <p>{order.phone}</p>
                {order.email && <p className="break-all">{order.email}</p>}
              </address>
            </FramePanel>
          </Frame>
          <Frame spacing="default">
            <FrameHeader>
              <FrameTitle>{t("Payment summary")}</FrameTitle>
            </FrameHeader>
            <FramePanel>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <dt className="text-muted-foreground">{t("Subtotal")}</dt>
                <dd className="text-right tabular-nums">
                  {money(order.subtotal, order.currency)}
                </dd>
                <dt className="text-muted-foreground">{t("Delivery")}</dt>
                <dd className="text-right tabular-nums">
                  {money(order.shippingFee, order.currency)}
                </dd>
                <dt className="font-medium">{t("Total")}</dt>
                <dd className="text-right font-medium tabular-nums">
                  {money(order.total, order.currency)}
                </dd>
                <dt className="text-muted-foreground">{t("Payment")}</dt>
                <dd className="text-right">
                  {order.paymentStatus === "PAID" ? t("Paid") : t("Unpaid")}
                </dd>
              </dl>
              <p className="mt-4 border-t pt-4 text-xs text-muted-foreground">
                {t(
                  "Cash on delivery. Mark paid after confirming collection or remittance.",
                )}
              </p>
            </FramePanel>
          </Frame>
        </div>
      </div>
      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!pending && !open) setConfirm(null);
        }}
      >
        <AlertDialogContent
          onEscapeKeyDown={(event) => {
            if (pending) event.preventDefault();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "archive"
                ? t("Archive this order?")
                : t("Cancel this order?")}
            </AlertDialogTitle>
            <AlertDialogDescription className="sr-only">
              {confirm === "archive"
                ? t(
                    "The order will leave the order book. Eligible unpaid items will be cancelled and their stock restored. History remains in the API.",
                  )
                : t(
                    "This cancels the order and returns its items to available stock. This action cannot be reversed.",
                  )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {mutation.error && (
            <Alert variant="destructive">
              <AlertTitle>{t("Unable to update")}</AlertTitle>
              <AlertDescription>
                {localizedError(mutation.error, language)}
              </AlertDescription>
            </Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>
              {t("Go back")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={(event) => {
                event.preventDefault();
                if (confirm === "archive") mutation.mutate("archive");
                else update({ status: "CANCELLED" });
              }}
            >
              {pending
                ? t("Updating…")
                : confirm === "archive"
                  ? t("Archive order")
                  : t("Cancel order")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
