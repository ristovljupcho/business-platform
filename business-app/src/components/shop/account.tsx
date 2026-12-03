"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { BillingAddressRequestSchema } from "@/lib/api/schemas";
import type {
  BillingAddressRequest,
  BillingAddressResponse,
} from "@/lib/api/types";
import { useShopSession } from "@/lib/auth/session";
import { localizedError } from "@/lib/i18n/errors";
import { useI18n } from "@/lib/i18n/provider";
import { EmptyState, ErrorState, OrderBadge } from "./common";

const addressFields = [
  { name: "fullName", label: "Full name", max: 200, required: true },
  { name: "addressLine1", label: "Address line 1", max: 300, required: true },
  { name: "addressLine2", label: "Address line 2", max: 300, required: false },
  { name: "city", label: "City", max: 100, required: true },
  { name: "postalCode", label: "Postal code", max: 20, required: true },
  {
    name: "country",
    label: "Country code",
    max: 2,
    required: true,
    pattern: "[A-Za-z]{2}",
  },
] as const;

export function Account() {
  const { t } = useI18n();
  const { api, ready, signedIn } = useShopSession();
  const profile = useQuery({
    queryKey: ["account", "profile"],
    queryFn: () => api.ensureAccount().then(() => true),
    enabled: ready && signedIn,
  });

  return (
    <div className="site-container flex max-w-4xl flex-col gap-6 py-10">
      <h1 className="text-3xl font-medium tracking-tight">{t("My account")}</h1>
      {profile.isError ? (
        <ErrorState
          error={profile.error}
          retry={() => void profile.refetch()}
        />
      ) : (
        <>
          <OrderHistory enabled={profile.isSuccess && signedIn} />
          <SavedAddresses enabled={profile.isSuccess && signedIn} />
        </>
      )}
    </div>
  );
}

function OrderHistory({ enabled }: { enabled: boolean }) {
  const { t, money, locale } = useI18n();
  const { api } = useShopSession();
  const orders = useQuery({
    queryKey: ["account", "orders"],
    queryFn: api.customerOrders,
    enabled,
  });

  return (
    <Card>
      <CardHeader>
        <h2 className="font-semibold">{t("Order history")}</h2>
      </CardHeader>
      <CardContent>
        {orders.isError ? (
          <ErrorState
            error={orders.error}
            retry={() => void orders.refetch()}
          />
        ) : orders.isPending ? (
          <Skeleton
            role="status"
            aria-label={t("Loading details")}
            className="h-24 w-full"
          />
        ) : orders.data.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="Orders placed while signed in will appear here."
          />
        ) : (
          <ul className="flex flex-col divide-y">
            {orders.data.map((order) => (
              <li
                key={order.id}
                className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <time dateTime={order.createdAt}>
                    {new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                    }).format(new Date(order.createdAt))}
                  </time>
                  <OrderBadge status={order.status} />
                </div>
                <p className="break-all text-xs text-muted-foreground">
                  {order.orderNumber}
                </p>
                <ul className="flex flex-col gap-1">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      {item.quantity} × {item.productName}
                    </li>
                  ))}
                </ul>
                <p className="font-medium tabular-nums">
                  {money(order.total, order.currency)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function SavedAddresses({ enabled }: { enabled: boolean }) {
  const { t, language } = useI18n();
  const { api } = useShopSession();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<BillingAddressResponse | "new">();
  const queryKey = ["account", "addresses"];
  const addresses = useQuery({
    queryKey,
    queryFn: api.billingAddresses.list,
    enabled,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const save = useMutation({
    mutationFn: (address: BillingAddressRequest) =>
      editing && editing !== "new"
        ? api.billingAddresses.update(editing.id, {
            address,
            version: editing.version,
          })
        : api.billingAddresses.create(address),
    onSuccess: async () => {
      setEditing(undefined);
      await refresh();
    },
  });
  const remove = useMutation({
    mutationFn: api.billingAddresses.delete,
    onSuccess: refresh,
  });
  const busy = save.isPending || remove.isPending;

  function startEdit(address: BillingAddressResponse | "new") {
    save.reset();
    remove.reset();
    setEditing(address);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = BillingAddressRequestSchema.safeParse({
      ...form,
      country: String(form.country).trim().toUpperCase(),
      addressLine2: form.addressLine2 || null,
    });
    if (parsed.success) save.mutate(parsed.data);
    else {
      const field = String(parsed.error.issues[0]?.path[0]);
      event.currentTarget
        .querySelector<HTMLInputElement>(`[name="${field}"]`)
        ?.focus();
      setValidation(t("Enter a valid billing address."));
      return;
    }
    setValidation(undefined);
  }

  const [validation, setValidation] = useState<string>();

  return (
    <Card>
      <CardHeader>
        <h2 className="font-semibold">{t("Billing addresses")}</h2>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {addresses.isError ? (
          <ErrorState
            error={addresses.error}
            retry={() => void addresses.refetch()}
          />
        ) : addresses.isPending ? (
          <Skeleton
            role="status"
            aria-label={t("Loading details")}
            className="h-24 w-full"
          />
        ) : (
          <>
            {addresses.data.length === 0 && !editing && (
              <EmptyState
                title="No saved addresses"
                description="Save a billing address to your account."
                action="Add address"
                onAction={() => startEdit("new")}
              />
            )}
            {addresses.data.length > 0 && (
              <ul className="flex flex-col divide-y">
                {addresses.data.map((address) => (
                  <li
                    key={address.id}
                    className="flex flex-wrap items-start justify-between gap-3 py-4 first:pt-0"
                  >
                    <address className="min-w-0 break-words not-italic">
                      <strong>{address.fullName}</strong>
                      <br />
                      {address.addressLine1}
                      {address.addressLine2 && `, ${address.addressLine2}`}
                      <br />
                      {address.postalCode} {address.city}, {address.country}
                    </address>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => startEdit(address)}
                      >
                        {t("Edit")}
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={busy || Boolean(editing)}
                          >
                            {t("Remove")}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              {t("Remove billing address")}
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              {address.addressLine1}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
                            <AlertDialogAction
                              variant="destructive"
                              onClick={() => remove.mutate(address.id)}
                            >
                              {t("Remove")}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {!editing && addresses.data.length > 0 && (
              <Button
                type="button"
                className="self-start"
                onClick={() => startEdit("new")}
                disabled={busy}
              >
                {t("Add address")}
              </Button>
            )}
            {editing && (
              <form
                key={editing === "new" ? "new" : editing.id}
                onSubmit={submit}
                aria-label={t("Billing address")}
              >
                <fieldset className="grid gap-4 sm:grid-cols-2" disabled={busy}>
                  {addressFields.map(
                    ({ name, label, max, required, ...options }) => (
                      <div key={name} className="flex flex-col gap-2">
                        <Label htmlFor={`billing-${name}`}>{t(label)}</Label>
                        <Input
                          id={`billing-${name}`}
                          name={name}
                          maxLength={max}
                          required={required}
                          defaultValue={
                            editing === "new" ? "" : (editing[name] ?? "")
                          }
                          {...options}
                        />
                      </div>
                    ),
                  )}
                  <div className="flex flex-wrap gap-2 sm:col-span-2">
                    <Button type="submit">{t("Save address")}</Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditing(undefined);
                        save.reset();
                        setValidation(undefined);
                      }}
                    >
                      {t("Cancel")}
                    </Button>
                  </div>
                </fieldset>
                {validation && (
                  <p className="mt-3 text-sm" role="alert">
                    {validation}
                  </p>
                )}
              </form>
            )}
            {(save.error || remove.error) && (
              <p role="alert" className="text-sm">
                {localizedError((save.error ?? remove.error)!, language)}
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
