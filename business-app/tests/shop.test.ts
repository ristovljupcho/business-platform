import assert from "node:assert/strict";
import { test } from "node:test";
import {
  changeCart,
  subtotal,
  matchesFilters,
  availableVariants,
  productPhoto,
  orderActions,
} from "../src/lib/shop/model";
import {
  createFilterQuery,
  createFilterRule,
  createFilterGroup,
} from "../src/components/reui/filters/filters-query";
import { seedData } from "../src/mocks/seedData";

test("cart writes replace quantities, prevent overselling, and leave existing state untouched", () => {
  const cart = [{ variantId: 1, quantity: 2 }];
  assert.deepEqual(changeCart(cart, 1, 3, 8), [{ variantId: 1, quantity: 3 }]);
  assert.deepEqual(cart, [{ variantId: 1, quantity: 2 }]);
  assert.deepEqual(changeCart(cart, 1, 0, 0), []);
  assert.throws(() => changeCart(cart, 1, 9, 8));
  assert.throws(() => changeCart(cart, 1, 1.5, 8));
  assert.throws(() => changeCart(cart, 1, -1, 8));
  assert.throws(() => changeCart(cart, 1, 100001, 200000));
});

test("subtotals use minor units rather than floating point addition", () => {
  assert.equal(
    subtotal([
      { price: 0.1, quantity: 1 },
      { price: 0.2, quantity: 1 },
    ]),
    0.3,
  );
  assert.equal(subtotal([{ price: 12.34, quantity: 3 }]), 37.02);
});

test("ReUI query evaluation honors nested groups, negative operators, and negation", () => {
  const query = createFilterQuery([
    createFilterRule({
      id: "category",
      path: ["categoryId"],
      operator: "is",
      value: "1",
    }),
    createFilterGroup({
      id: "names",
      combinator: "or",
      rules: [
        createFilterRule({
          id: "shirt",
          path: ["name"],
          operator: "contains",
          value: "SHIRT",
        }),
        createFilterRule({
          id: "cap",
          path: ["name"],
          operator: "contains",
          value: "cap",
        }),
      ],
    }),
  ]);
  assert.equal(
    matchesFilters(query, { categoryId: 1, name: "Nike shirt" }),
    true,
  );
  assert.equal(
    matchesFilters(query, { categoryId: 2, name: "Nike shirt" }),
    false,
  );
  assert.equal(matchesFilters(query, { categoryId: 1, name: "Hoodie" }), false);
  assert.equal(
    matchesFilters(
      createFilterRule({
        id: "not",
        path: ["name"],
        operator: "not_contains",
        value: "shirt",
      }),
      { name: "Cap" },
    ),
    true,
  );
  assert.equal(
    matchesFilters(
      createFilterRule({
        id: "negated",
        path: ["name"],
        operator: "contains",
        value: "shirt",
        negated: true,
      }),
      { name: "Shirt" },
    ),
    false,
  );
  assert.equal(
    matchesFilters(
      createFilterRule({
        id: "price",
        path: ["price"],
        operator: "greater_than",
        value: 100,
      }),
      { price: 101 },
    ),
    true,
  );
  assert.equal(matchesFilters(createFilterQuery(), {}), true);
});

test("draft products and inactive variants are excluded from purchase options", () => {
  const product = seedData.products[0];
  assert.equal(
    availableVariants({ ...product, status: "DRAFT" }, seedData.productVariants)
      .length,
    0,
  );
  assert.ok(
    availableVariants(product, seedData.productVariants).every(
      (variant) => variant.active && variant.productId === product.id,
    ),
  );
});

test("real API images override sample photos and selected variant images precede shared ones", () => {
  const product = seedData.products[0];
  const shared = {
    ...seedData.productImages[0],
    url: "https://example.com/shared.jpg",
    variantId: null,
    sortOrder: 0,
  };
  const specific = {
    ...shared,
    id: 100,
    variantId: 1,
    url: "https://example.com/variant.jpg",
    sortOrder: 10,
  };
  assert.equal(productPhoto(product, [shared, specific], 1).src, specific.url);
  assert.equal(productPhoto(product, [shared, specific], 2).src, shared.url);
  assert.equal(productPhoto(product, seedData.productImages).sample, true);
});

test("order actions follow the API state machine and payment restrictions", () => {
  const base = seedData.shopOrders[0];
  assert.equal(
    orderActions({ ...base, status: "PLACED", paymentStatus: "UNPAID" })
      .editItems,
    true,
  );
  assert.equal(orderActions({ ...base, status: "CONFIRMED" }).editItems, false);
  assert.equal(
    orderActions({ ...base, status: "COMPLETED", paymentStatus: "UNPAID" }).pay,
    true,
  );
  assert.equal(orderActions({ ...base, status: "COMPLETED" }).archive, false);
  assert.equal(orderActions({ ...base, status: "CANCELLED" }).cancel, false);
  assert.equal(
    orderActions({ ...base, status: "COMPLETED", paymentStatus: "PAID" }).pay,
    false,
  );
});

test("jewellery demo has matching images, options, and order snapshots", async () => {
  const { jewellerySeed } = await import("../src/mocks/jewellerySeed");
  for (const product of jewellerySeed.products.filter(
    (product) => product.status === "ACTIVE",
  )) {
    const photo = productPhoto(product, jewellerySeed.productImages);
    assert.equal(photo.sample, true);
    assert.ok(photo.src?.startsWith("/images/jewellery-"));
  }
  for (const order of jewellerySeed.shopOrders)
    for (const item of order.items) {
      const variant = jewellerySeed.productVariants.find(
        (variant) => variant.id === item.variantId,
      )!;
      const product = jewellerySeed.products.find(
        (product) => product.id === variant.productId,
      )!;
      assert.equal(item.productName, product.name);
      assert.equal(item.sku, variant.sku);
      assert.equal(
        item.variantDescription,
        variant.size + " / " + variant.color,
      );
    }
});
