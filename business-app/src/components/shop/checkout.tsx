"use client";
import { useI18n } from "@/lib/i18n/provider";

import { useRef, useState, type FormEvent } from "react";
import type { ZodIssue } from "zod";
import { validationMessage } from "@/lib/i18n/errors";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Banknote } from "lucide-react";
import { useShopSession } from "@/lib/auth/session";
import { clerkEnabled } from "@/lib/auth/config";
import { CreateShopOrderRequestSchema } from "@/lib/api/schemas";
import type { ShopOrderResponse } from "@/lib/api/types";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertTitle, AlertDescription } from "@/components/reui/alert";
import { BagSummary, useBag } from "./bag";
import { DetailSkeleton, EmptyState, ErrorState } from "./common";

const fields = [
  {
    name: "recipientName",
    label: "Full name",
    autoComplete: "name",
    required: true,
    maxLength: 200,
  },
  {
    name: "phone",
    label: "Phone number",
    type: "tel",
    autoComplete: "tel",
    required: true,
    maxLength: 50,
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
    required: true,
    maxLength: 254,
  },
  {
    name: "addressLine1",
    label: "Street address",
    autoComplete: "address-line1",
    required: true,
    maxLength: 300,
  },
  {
    name: "addressLine2",
    label: "Apartment, floor, etc. (optional)",
    autoComplete: "address-line2",
    maxLength: 300,
  },
  {
    name: "city",
    label: "City",
    autoComplete: "address-level2",
    required: true,
    maxLength: 100,
  },
  {
    name: "postalCode",
    label: "Postal code",
    autoComplete: "postal-code",
    required: true,
    maxLength: 20,
  },
  {
    name: "country",
    label: "Country code",
    autoComplete: "country",
    required: true,
    maxLength: 2,
    defaultValue: "MK",
  },
];

export function Checkout() {
  const { api, ready, signedIn } = useShopSession();
  const { t, money, language } = useI18n();

  const { catalog, cart, lines, invalid } = useBag();
  const queryClient = useQueryClient();
  const checkoutKey = useRef<string | null>(null);
  const [validation, setValidation] = useState<Record<string, ZodIssue>>({});
  const [receipt, setReceipt] = useState<ShopOrderResponse>();
  const mutation = useMutation({
    mutationFn: api.shopOrders.create,
    onSuccess: (order) => {
      setReceipt(order);
      window.scrollTo({ top: 0, behavior: "instant" });
      cart.clear();
      queryClient.invalidateQueries();
    },
    onError: () => {
      catalog.refetch();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || mutation.isPending || invalid) return;
    checkoutKey.current ??= crypto.randomUUID();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = CreateShopOrderRequestSchema.safeParse({
      ...form,
      country: String(form.country).trim().toUpperCase(),
      email: String(form.email ?? "").trim(),
      addressLine2: form.addressLine2 || null,
      notes: form.notes || null,
      checkoutKey: checkoutKey.current,
      items: cart.items,
    });
    if (!parsed.success) {
      const errors = Object.fromEntries(
        parsed.error.issues.map((issue) => [String(issue.path[0]), issue]),
      );
      setValidation(errors);
      event.currentTarget
        .querySelector<HTMLInputElement>(`[name="${Object.keys(errors)[0]}"]`)
        ?.focus();
      return;
    }
    setValidation({});
    mutation.mutate(parsed.data);
  }

  if (receipt)
    return (
      <div className="site-container mx-auto max-w-2xl py-16">
        <Card>
          <CardHeader>
            <p className="flex items-center gap-2 text-sm font-medium">
              <Check className="size-5 text-primary" aria-hidden="true" />
              {t("Order received")}
            </p>
            <CardTitle>{t("You found your everyday.")}</CardTitle>
            <CardDescription>
              {t("Thanks,")} {receipt.recipientName}
              {t(". Your order is placed.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <p className="break-all text-xs text-muted-foreground">
              {t("Order reference:")} {receipt.orderNumber}
            </p>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <dt className="text-muted-foreground">{t("Subtotal")}</dt>
              <dd className="text-right tabular-nums">
                {money(receipt.subtotal, receipt.currency)}
              </dd>
              <dt className="text-muted-foreground">{t("Delivery")}</dt>
              <dd className="text-right tabular-nums">
                {money(receipt.shippingFee, receipt.currency)}
              </dd>
              <dt className="font-medium">{t("Total due on delivery")}</dt>
              <dd className="text-right font-medium tabular-nums">
                {money(receipt.total, receipt.currency)}
              </dd>
            </dl>
            <p className="border-t pt-4 text-sm text-muted-foreground">
              {t("Deliver to")} {receipt.addressLine1}, {receipt.city},{" "}
              {receipt.postalCode}, {receipt.country}.
            </p>
            <Alert variant="success">
              <AlertTitle>{t("Pay when it arrives")}</AlertTitle>
              <AlertDescription>
                {t(
                  "Your payment method is cash on delivery. No online payment was taken.",
                )}
              </AlertDescription>
            </Alert>
            <Button asChild>
              <Link href="/#collection">{t("Back to the collection")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  return (
    <div className="site-container flex flex-col gap-8 py-10">
      <Link href="/cart" className="nav-link flex w-fit items-center gap-2">
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("Back to your bag")}
      </Link>
      <div className="flex flex-col gap-3 border-b pb-6">
        <p className="section-label text-primary">
          {t("02 / Delivery & payment")}
        </p>
        <h1 className="page-heading">{t("Make it yours.")}</h1>
      </div>
      {catalog.isPending ? (
        <DetailSkeleton />
      ) : catalog.error ? (
        <ErrorState error={catalog.error} retry={() => catalog.refetch()} />
      ) : lines.length === 0 ? (
        <EmptyState
          title={t("Your bag is empty")}
          description={t("Find a favorite before heading to checkout.")}
        />
      ) : invalid ? (
        <EmptyState
          title={t("Your bag needs updating")}
          description={t(
            "Availability changed. Review your pieces before placing your order.",
          )}
          action={t("Review bag")}
          href="/cart"
        />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <Card>
            <CardHeader>
              <CardTitle>{t("Delivery details")}</CardTitle>
              <CardDescription>
                {t("Tell us where your new favorites are going.")}
              </CardDescription>
              {clerkEnabled && ready && !signedIn && (
                <Link
                  className="text-sm text-primary underline"
                  href="/sign-in?redirect_url=%2Fcheckout"
                >
                  {t("Sign in to save this order to your account")}
                </Link>
              )}
            </CardHeader>
            <CardContent>
              <form
                noValidate
                onSubmit={submit}
                className="flex flex-col gap-6"
                aria-label={t("Checkout")}
                aria-busy={mutation.isPending}
              >
                <fieldset
                  disabled={mutation.isPending}
                  className="grid min-w-0 gap-4 sm:grid-cols-2"
                >
                  <legend className="sr-only">
                    {t("Recipient and address")}
                  </legend>
                  {fields.map((field) => (
                    <div key={field.name} className="flex flex-col gap-2">
                      <Label htmlFor={field.name}>{t(field.label)}</Label>
                      <Input
                        id={field.name}
                        name={field.name}
                        type={field.type ?? "text"}
                        autoComplete={field.autoComplete}
                        required={field.required}
                        maxLength={field.maxLength}
                        defaultValue={field.defaultValue}
                        aria-invalid={Boolean(validation[field.name])}
                        aria-describedby={
                          validation[field.name]
                            ? `${field.name}-error`
                            : undefined
                        }
                      />
                      {validation[field.name] && (
                        <p
                          id={`${field.name}-error`}
                          role="alert"
                          className="text-xs text-destructive"
                        >
                          {validationMessage(validation[field.name], language)}
                        </p>
                      )}
                    </div>
                  ))}
                  <div className="flex flex-col gap-2 sm:col-span-2">
                    <Label htmlFor="notes">
                      {t("Delivery notes (optional)")}
                    </Label>
                    <Textarea
                      id="notes"
                      name="notes"
                      maxLength={2000}
                      placeholder={t(
                        "Anything that will help your delivery find you.",
                      )}
                    />
                  </div>
                </fieldset>
                <div className="flex items-center gap-3 border-y py-4">
                  <Banknote
                    className="size-5 text-primary"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-0.5">
                    <p className="text-sm font-medium">
                      {t("Cash on delivery")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t("Pay the confirmed total when your order arrives.")}
                    </p>
                  </div>
                </div>
                {mutation.error && (
                  <ErrorState
                    error={mutation.error}
                    retry={() => {
                      if (mutation.variables)
                        mutation.mutate(mutation.variables);
                    }}
                  />
                )}
                <Button
                  type="submit"
                  size="lg"
                  disabled={!ready || mutation.isPending}
                >
                  {mutation.isPending
                    ? t("Placing your order…")
                    : t("Place order")}
                </Button>
                <p className="text-xs text-muted-foreground">
                  {t("Your order will be confirmed before completion.")}
                </p>
              </form>
            </CardContent>
          </Card>
          <BagSummary checkout />
        </div>
      )}
    </div>
  );
}
