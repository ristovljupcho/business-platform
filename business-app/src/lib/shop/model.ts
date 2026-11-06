import type {
  OrderItemRequest,
  ProductImageResponse,
  ProductResponse,
  ProductVariantResponse,
  ShopOrderResponse,
} from "@/lib/api/types";
import type { FilterNode } from "@/components/reui/filters/filters-types";

export const shopCurrency = process.env.NEXT_PUBLIC_SHOP_CURRENCY || "MKD";
export function money(amount: number, currency = shopCurrency) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function subtotal(items: { price: number; quantity: number }[]) {
  return (
    items.reduce(
      (total, item) => total + Math.round(item.price * 100) * item.quantity,
      0,
    ) / 100
  );
}

export function changeCart(
  items: OrderItemRequest[],
  variantId: number,
  quantity: number,
  stock: number,
): OrderItemRequest[] {
  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 0 ||
    quantity > Math.min(stock, 100000)
  )
    throw new Error("Choose a quantity within the available stock.");
  const remaining = items.filter((item) => item.variantId !== variantId);
  if (quantity > 0) remaining.push({ variantId, quantity });
  if (remaining.length > 100)
    throw new Error("A cart can contain up to 100 different variants.");
  return remaining;
}

export function availableVariants(
  product: ProductResponse,
  variants: ProductVariantResponse[],
) {
  return variants.filter(
    (variant) =>
      variant.productId === product.id &&
      variant.active &&
      product.status === "ACTIVE",
  );
}

const demoPhotos: Record<string, string> = {
  "mock-olive-bracelet": "/images/jewellery-hero.png",
  "mock-pearl-bracelet": "/images/jewellery-pearl.png",
  "mock-pebble-necklace": "/images/jewellery-pendant.png",
  "mock-clay-earrings": "/images/jewellery-earrings.png",
  "mock-glass-bead-bracelet": "/images/jewellery-hero.png",
  "mock-wire-wrapped-pendant": "/images/jewellery-pendant.png",
  "mock-clay-stud-earrings": "/images/jewellery-earrings.png",
};

export function productPhoto(
  product: ProductResponse,
  images: ProductImageResponse[],
  variantId?: number,
) {
  const candidates = images.filter(
    (image) =>
      image.productId === product.id &&
      (image.variantId === null || image.variantId === variantId),
  );
  candidates.sort(
    (a, b) =>
      Number(b.variantId === variantId) - Number(a.variantId === variantId) ||
      a.sortOrder - b.sortOrder,
  );
  const image = candidates[0];
  const sample =
    (!image || image.url.startsWith("https://placehold.co/")) &&
    demoPhotos[product.slug];
  return {
    src: sample || image?.url || null,
    alt: sample
      ? `Sample photography for ${product.name}`
      : image?.altText || product.name,
    sample: Boolean(sample),
  };
}

export function matchesFilters(
  query: FilterNode,
  values: Record<string, unknown>,
): boolean {
  if (query.type === "group") {
    return query.combinator === "and"
      ? query.rules.every((rule) => matchesFilters(rule, values))
      : query.rules.length === 0 ||
          query.rules.some((rule) => matchesFilters(rule, values));
  }
  if (!query.operator || query.value === undefined || query.value === "")
    return true;
  const actual = values[query.path[0]];
  const text = String(actual ?? "").toLowerCase();
  const expected = String(query.value).toLowerCase();
  let matches: boolean;
  switch (query.operator) {
    case "is":
      matches = text === expected;
      break;
    case "is_not":
      matches = text !== expected;
      break;
    case "contains":
      matches = text.includes(expected);
      break;
    case "not_contains":
      matches = !text.includes(expected);
      break;
    case "greater_than":
      matches = Number(actual) > Number(query.value);
      break;
    case "less_than":
      matches = Number(actual) < Number(query.value);
      break;
    default:
      matches = false;
  }
  return query.negated ? !matches : matches;
}

export function orderActions(order: ShopOrderResponse) {
  return {
    editItems: order.status === "PLACED" && order.paymentStatus === "UNPAID",
    confirm: order.status === "PLACED",
    complete: order.status === "CONFIRMED",
    pay: order.status === "COMPLETED" && order.paymentStatus === "UNPAID",
    cancel:
      (order.status === "PLACED" || order.status === "CONFIRMED") &&
      order.paymentStatus === "UNPAID",
    archive: order.status !== "COMPLETED" && order.paymentStatus === "UNPAID",
  };
}
