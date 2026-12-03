import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { handlers } from "../src/mocks/handlers";
import { database } from "../src/mocks/database";
import * as schemas from "../src/lib/api/schemas";
import type { CreateShopOrderRequest } from "../src/lib/api/types";

const server = setupServer(...handlers);
let shopApi: typeof import("../src/lib/api/client").shopApi;
before(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://localhost/api";
  shopApi = (await import("../src/lib/api/client")).shopApi;
  server.listen({ onUnhandledFrame: "error" });
});
beforeEach(() => database.reset());
after(() => server.close());

function checkout(
  overrides: Partial<CreateShopOrderRequest> = {},
): CreateShopOrderRequest {
  return {
    checkoutKey: "test-checkout",
    recipientName: "Test Customer",
    phone: "+38970000000",
    email: "guest@example.com",
    addressLine1: "Test Street 1",
    city: "Skopje",
    postalCode: "1000",
    country: "MK",
    items: [{ variantId: 1, quantity: 2 }],
    ...overrides,
  };
}

test("all fixture collections match the generated response DTOs and ordered list routes", async () => {
  const cases = [
    [shopApi.categories, schemas.CategoryResponseSchema],
    [shopApi.products, schemas.ProductResponseSchema],
    [shopApi.productVariants, schemas.ProductVariantResponseSchema],
    [shopApi.productImages, schemas.ProductImageResponseSchema],
    [shopApi.shopOrders, schemas.ShopOrderResponseSchema],
  ] as const;
  for (const [api, schema] of cases) {
    const rows = await api.list();
    assert.ok(rows.length > 0);
    assert.deepEqual(
      rows.map((row) => row.id),
      rows.map((row) => row.id).sort((a, b) => a - b),
    );
    for (const row of rows) schema.parse(row);
    assert.equal((await api.get(rows[0].id)).id, rows[0].id);
  }
});

test("public catalog stays anonymous and signed-in checkout forwards a bearer token", async () => {
  const { createShopApi } = await import("../src/lib/api/client");
  let catalogAuthorization: string | null | undefined;
  let checkoutAuthorization: string | null | undefined;
  server.use(
    http.get("http://localhost/api/catalog", ({ request }) => {
      catalogAuthorization = request.headers.get("Authorization");
      return HttpResponse.json({
        products: [],
        categories: [],
        variants: [],
        images: [],
      });
    }),
    http.post("http://localhost/api/shopOrders", ({ request }) => {
      checkoutAuthorization = request.headers.get("Authorization");
      return HttpResponse.json({ userId: "user_test" }, { status: 201 });
    }),
  );
  try {
    const signedInApi = createShopApi(async () => "example-session");
    await signedInApi.catalog();
    const order = await signedInApi.shopOrders.create(checkout());

    assert.equal(catalogAuthorization, null);
    assert.equal(checkoutAuthorization, "Bearer example-session");
    assert.equal(order.userId, "user_test");
  } finally {
    server.resetHandlers();
  }
});

test("catalog create/update/delete, nullable fields, and stale versions", async () => {
  const category = await shopApi.categories.create({
    name: "New category",
    slug: "new-category",
  });
  const product = await shopApi.products.create({
    name: "New product",
    slug: "new-product",
    categoryId: category.id,
  });
  assert.equal(product.status, "DRAFT");
  assert.equal(product.description, null);
  const updated = await shopApi.products.update(product.id, {
    name: "Updated",
    slug: product.slug,
    status: "ACTIVE",
    version: product.version,
  });
  assert.equal(updated.version, 1);
  assert.equal(updated.categoryId, null);
  await assert.rejects(
    shopApi.products.update(product.id, {
      name: "Stale",
      slug: product.slug,
      status: "ACTIVE",
      version: 0,
    }),
    { status: 409 },
  );
  await shopApi.products.delete(product.id);
  await assert.rejects(shopApi.products.get(product.id), { status: 404 });
  await shopApi.categories.delete(category.id);
});

test("catalog rejects invalid DTOs, duplicate keys, references, and mismatched images", async () => {
  await assert.rejects(
    shopApi.categories.create({ name: " ", slug: "bad slug" }),
    { status: 400 },
  );
  await assert.rejects(
    shopApi.categories.create({ name: "Duplicate", slug: "mock-bracelets" }),
    { status: 409 },
  );
  await assert.rejects(
    shopApi.productImages.create({
      productId: 1,
      variantId: 4,
      url: "https://example.com/test.jpg",
      altText: "Image",
      sortOrder: 0,
    }),
    { status: 400 },
  );
  await assert.rejects(shopApi.products.delete(1), { status: 409 });
  await assert.rejects(shopApi.productVariants.delete(2), { status: 409 });
});

test("variant and image updates keep immutable product parents", async () => {
  const variant = await shopApi.productVariants.create({
    productId: 1,
    sku: "NEW-SKU",
    size: "XXL",
    color: "Red",
    price: 12.34,
    stockQuantity: 2,
    active: true,
  });
  const image = await shopApi.productImages.create({
    productId: 1,
    variantId: variant.id,
    url: "https://example.com/test.jpg",
    altText: "Test",
    sortOrder: 0,
  });
  const updated = await shopApi.productImages.update(image.id, {
    url: image.url,
    altText: "Updated",
    sortOrder: 1,
    version: 0,
  });
  assert.equal(updated.productId, 1);
  assert.equal(updated.variantId, null);
  await shopApi.productImages.delete(image.id);
  const updatedVariant = await shopApi.productVariants.update(variant.id, {
    ...variant,
    price: 20,
  });
  assert.equal(updatedVariant.productId, 1);
  await shopApi.productVariants.delete(variant.id);
});

test("checkout calculates snapshots and totals, changes stock, and rejects duplicate keys", async () => {
  const stock = (await shopApi.productVariants.get(1)).stockQuantity;
  const order = await shopApi.shopOrders.create(checkout());
  schemas.ShopOrderResponseSchema.parse(order);
  assert.equal(order.userId, null);
  assert.equal(order.email, "guest@example.com");
  assert.equal(order.total, 2400);
  assert.equal(order.items[0].productName, "Olive & stone bracelet");
  assert.equal(order.paymentMethod, "CASH_ON_DELIVERY");
  assert.equal((await shopApi.productVariants.get(1)).stockQuantity, stock - 2);
  await assert.rejects(shopApi.shopOrders.create(checkout()), { status: 409 });
});

test("guest checkout requires a valid email and does not accept account ownership", () => {
  for (const email of [undefined, null, "", "   ", "invalid"]) {
    assert.equal(
      schemas.CreateShopOrderRequestSchema.safeParse({ ...checkout(), email })
        .success,
      false,
    );
  }
  const request = schemas.CreateShopOrderRequestSchema.parse({
    ...checkout(),
    userId: 123,
  });
  assert.equal("userId" in request, false);
});

test("rejected multi-item checkout leaves stock untouched", async () => {
  const before = await shopApi.productVariants.list();
  await assert.rejects(
    shopApi.shopOrders.create(
      checkout({
        items: [
          { variantId: 1, quantity: 1 },
          { variantId: 3, quantity: 1 },
        ],
      }),
    ),
    { status: 409 },
  );
  assert.deepEqual(await shopApi.productVariants.list(), before);
  await assert.rejects(
    shopApi.shopOrders.create(
      checkout({
        items: [
          { variantId: 1, quantity: 1 },
          { variantId: 1, quantity: 1 },
        ],
      }),
    ),
    { status: 400 },
  );
  assert.deepEqual(await shopApi.productVariants.list(), before);
});

test("item replacement preserves prices and cancellation restores stock exactly once", async () => {
  const initial = await shopApi.productVariants.get(1);
  let order = await shopApi.shopOrders.create(checkout());
  const variant = await shopApi.productVariants.get(1);
  await shopApi.productVariants.update(1, { ...variant, price: 9999 });
  order = await shopApi.shopOrders.update(order.id, {
    status: "PLACED",
    paymentStatus: "UNPAID",
    version: order.version,
    items: [{ variantId: 1, quantity: 3 }],
  });
  assert.equal(order.items[0].unitPrice, initial.price);
  assert.equal(order.total, 3600);
  order = await shopApi.shopOrders.update(order.id, {
    status: "CANCELLED",
    paymentStatus: "UNPAID",
    version: order.version,
  });
  await shopApi.shopOrders.update(order.id, {
    status: "CANCELLED",
    paymentStatus: "UNPAID",
    version: order.version,
  });
  assert.equal(
    (await shopApi.productVariants.get(1)).stockQuantity,
    initial.stockQuantity,
  );
  await shopApi.shopOrders.delete(order.id);
  await assert.rejects(shopApi.shopOrders.get(order.id), { status: 404 });
  assert.equal(
    (await shopApi.productVariants.get(1)).stockQuantity,
    initial.stockQuantity,
  );
  await assert.rejects(shopApi.shopOrders.create(checkout()), { status: 409 });
});

test("order transitions prevent early payment, paid deletion, and payment reversal", async () => {
  let order = await shopApi.shopOrders.create(checkout());
  await assert.rejects(
    shopApi.shopOrders.update(order.id, {
      status: "COMPLETED",
      paymentStatus: "PAID",
      version: 0,
    }),
    { status: 409 },
  );
  await assert.rejects(
    shopApi.shopOrders.update(order.id, {
      status: "CONFIRMED",
      paymentStatus: "PAID",
      version: 0,
    }),
    { status: 409 },
  );
  order = await shopApi.shopOrders.update(order.id, {
    status: "CONFIRMED",
    paymentStatus: "UNPAID",
    version: 0,
  });
  order = await shopApi.shopOrders.update(order.id, {
    status: "COMPLETED",
    paymentStatus: "PAID",
    version: order.version,
  });
  await assert.rejects(shopApi.shopOrders.delete(order.id), { status: 409 });
  await assert.rejects(
    shopApi.shopOrders.update(order.id, {
      status: "COMPLETED",
      paymentStatus: "UNPAID",
      version: order.version,
    }),
    { status: 409 },
  );
});
