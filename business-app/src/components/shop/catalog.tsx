"use client";
import { useI18n } from "@/lib/i18n/provider";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  PackageCheck,
  Heart,
} from "lucide-react";
import { useCatalog } from "@/lib/shop/queries";
import { availableVariants, matchesFilters } from "@/lib/shop/model";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LocalizedFilters as Filters } from "./localized-filters";
import {
  createFilterQuery,
  createFilterRule,
} from "@/components/reui/filters/filters-query";
import type { FilterField } from "@/components/reui/filters/filters-types";
import { Badge } from "@/components/reui/badge";
import {
  CatalogSkeleton,
  EmptyState,
  ErrorState,
  ProductPhoto,
} from "./common";

export function Catalog() {
  const { t, money } = useI18n();

  const catalog = useCatalog();
  const [query, setQuery] = useState(() => createFilterQuery());
  const [sort, setSort] = useState("featured");
  const data = catalog.data;
  const fields: FilterField[] = [
    {
      id: "categoryId",
      label: "Category",
      type: "select",
      options:
        data?.categories.map((category) => ({
          value: String(category.id),
          label: category.name,
        })) ?? [],
      operators: [
        { value: "is", label: "is" },
        { value: "is_not", label: "is not" },
      ],
    },
    {
      id: "name",
      label: "Product name",
      type: "text",
      operators: [
        { value: "contains", label: "contains" },
        { value: "not_contains", label: "does not contain" },
      ],
    },
    {
      id: "price",
      label: "Price",
      type: "number",
      operators: [
        { value: "greater_than", label: "is above" },
        { value: "less_than", label: "is below" },
      ],
    },
  ];
  const products =
    data?.products
      .filter((product) => product.status === "ACTIVE")
      .map((product) => {
        const variants = availableVariants(product, data.variants);
        return {
          product,
          variants,
          price: variants.length
            ? Math.min(...variants.map((variant) => variant.price))
            : null,
        };
      })
      .filter(({ product, price }) =>
        matchesFilters(query, { ...product, name: t(product.name), price }),
      ) ?? [];
  products.sort((a, b) =>
    sort === "price-low"
      ? (a.price ?? Infinity) - (b.price ?? Infinity)
      : sort === "price-high"
        ? (b.price ?? -1) - (a.price ?? -1)
        : a.product.id - b.product.id,
  );
  const categoryRule = query.rules.find(
    (rule) => rule.type === "rule" && rule.id === "category-navigation",
  );
  const activeCategory =
    categoryRule?.type === "rule" ? String(categoryRule.value) : "all";
  function chooseCategory(value: string) {
    setQuery(
      createFilterQuery([
        ...query.rules.filter((rule) => rule.id !== "category-navigation"),
        ...(value === "all"
          ? []
          : [
              createFilterRule({
                id: "category-navigation",
                path: ["categoryId"],
                operator: "is",
                value,
              }),
            ]),
      ]),
    );
  }

  return (
    <>
      <section className="bg-secondary/40" aria-labelledby="hero-title">
        <div className="site-container grid min-w-0 gap-8 py-10 md:grid-cols-[1fr_1.15fr] md:py-14">
          <div className="flex min-w-0 flex-col items-start justify-center gap-8 py-4">
            <p className="section-label flex items-center gap-2">
              {t("Handmade bracelets & jewellery")}
            </p>
            <div className="flex flex-col items-start gap-6">
              <h1 id="hero-title" className="campaign-heading">
                {t("Little treasures,")}
                <br />
                {t("made by hand.")}
              </h1>
              <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                {t(
                  "Earthy tones, delicate details, and pieces to keep close. Handmade jewellery for your everyday moments.",
                )}
              </p>
              <Button asChild size="lg">
                <Link href="#collection">
                  {t("Shop the collection")}
                  <ArrowUpRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
          <div className="relative min-w-0">
            <div className="relative aspect-[4/5] overflow-hidden md:aspect-square">
              <Image
                src="/images/jewellery-hero.png"
                alt={t(
                  "Sample handmade olive and stone bracelet on natural linen",
                )}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 55vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>
      <div className="border-b bg-secondary">
        <div className="site-container flex flex-wrap items-center justify-between gap-4 py-4 text-xs font-medium text-secondary-foreground">
          <span className="flex items-center gap-2">
            <Heart className="size-4" aria-hidden="true" /> {t("Made by hand")}
          </span>
          <span className="flex items-center gap-2">
            <Banknote className="size-4" aria-hidden="true" />{" "}
            {t("Pay on delivery")}
          </span>
          <span className="flex items-center gap-2">
            <PackageCheck className="size-4" aria-hidden="true" />{" "}
            {t("A little something personal.")}
          </span>
        </div>
      </div>
      <section
        id="collection"
        className="site-container flex flex-col gap-8 py-12 md:py-20"
        aria-labelledby="collection-title"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6">
          <div className="flex flex-col gap-3">
            <p className="section-label text-primary">{t("The collection")}</p>
            <h2 id="collection-title" className="page-heading">
              {t("Made to be treasured.")}
            </h2>
          </div>
          <p
            className="text-xs tabular-nums text-muted-foreground"
            aria-live="polite"
          >
            {data
              ? `${products.length} ${products.length === 1 ? t("piece") : t("pieces")}`
              : t("Finding your jewellery…")}
          </p>
        </div>
        <div className="grid min-w-0 gap-8 ">
          <aside
            className="flex min-w-0 flex-col gap-6"
            aria-label={t("Collection categories")}
          >
            <div className="flex flex-col gap-3 ">
              <h3 className="section-label text-muted-foreground">
                {t("Browse by")}
              </h3>
              {data && (
                <div
                  className="flex flex-wrap gap-2"
                  aria-label={t("Shop by category")}
                >
                  <Button
                    type="button"
                    className="justify-start"
                    variant={activeCategory === "all" ? "secondary" : "ghost"}
                    aria-pressed={activeCategory === "all"}
                    onClick={() => chooseCategory("all")}
                  >
                    {t("All pieces")}
                    <ArrowRight aria-hidden="true" />
                  </Button>
                  {data.categories.map((category) => (
                    <Button
                      key={category.id}
                      type="button"
                      className="justify-start"
                      variant={
                        activeCategory === String(category.id)
                          ? "secondary"
                          : "ghost"
                      }
                      aria-pressed={activeCategory === String(category.id)}
                      onClick={() => chooseCategory(String(category.id))}
                    >
                      {t(category.name)}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </aside>
          <div className="flex min-w-0 flex-col gap-6">
            {data && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Filters
                    fields={fields}
                    query={query}
                    onQueryChange={setQuery}
                    showClear
                  />
                </div>
                <Select value={sort} onValueChange={setSort}>
                  <SelectTrigger aria-label={t("Sort collection")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="featured">{t("Featured")}</SelectItem>
                    <SelectItem value="price-low">
                      {t("Price: low to high")}
                    </SelectItem>
                    <SelectItem value="price-high">
                      {t("Price: high to low")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            {catalog.isPending ? (
              <CatalogSkeleton />
            ) : catalog.error ? (
              <ErrorState
                error={catalog.error}
                retry={() => catalog.refetch()}
              />
            ) : products.length === 0 ? (
              <EmptyState
                title={t("Nothing here just yet")}
                description={t(
                  "Try a different category or clear your filters.",
                )}
                action={t("Reset filters")}
                onAction={() => setQuery(createFilterQuery())}
              />
            ) : (
              <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
                {products.map(({ product, variants, price }) => (
                  <Card key={product.id}>
                    <CardContent>
                      <Link
                        href={`/products/${product.slug}`}
                        className="group flex flex-col gap-3 focus-visible:outline-offset-4"
                        aria-label={t("Explore {value0}", {
                          value0: t(String(product.name)),
                        })}
                      >
                        <ProductPhoto
                          product={product}
                          images={data!.images}
                          className="aspect-square"
                        />
                        <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                          {t(
                            data!.categories.find(
                              (category) => category.id === product.categoryId,
                            )?.name ?? "Essentials",
                          )}
                          <ArrowUpRight
                            className="size-4 transition-colors group-hover:text-primary"
                            aria-hidden="true"
                          />
                        </span>
                      </Link>
                    </CardContent>
                    <CardHeader>
                      <CardTitle>
                        <Link
                          href={`/products/${product.slug}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {t(product.name)}
                        </Link>
                      </CardTitle>
                      <CardDescription className="flex items-center justify-between gap-2">
                        <span className="font-semibold tabular-nums text-foreground">
                          {price === null ? t("Coming soon") : money(price)}
                        </span>
                        <span className="text-xs">
                          {variants.length}{" "}
                          {variants.length === 1 ? t("option") : t("options")}
                        </span>
                      </CardDescription>
                      {variants.every(
                        (variant) => variant.stockQuantity === 0,
                      ) && (
                        <Badge variant="warning-light">
                          {t("Out of stock")}
                        </Badge>
                      )}
                    </CardHeader>
                  </Card>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              {t(
                "Demo jewellery and AI-generated sample imagery. Open a piece for available options.",
              )}
            </p>
          </div>
        </div>
      </section>
      <section
        id="our-way"
        className="border-y bg-secondary"
        aria-labelledby="approach-title"
      >
        <div className="site-container grid items-center gap-8 py-12 md:grid-cols-2 md:py-16 lg:gap-16">
          <div className="relative aspect-[4/3] overflow-hidden">
            <Image
              src="/images/jewellery-pearl.png"
              alt={t("Sample pearl bracelet on linen")}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col items-start gap-6">
            <p className="section-label text-primary">
              {t("Our little world")}
            </p>
            <h2 id="approach-title" className="page-heading">
              {t("A slower kind")}
              <br />
              {t("of beautiful.")}
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              {t(
                "Simple forms, earthy colours, and the personal touch of something made by hand. Bracelets and jewellery to wear your own way, or give to someone close.",
              )}
            </p>
            <Button asChild variant="outline">
              <Link href="#collection">
                {t("Explore the jewellery")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
