import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogFormValues, type AdminField } from "../src/lib/shop/admin-form";
import {
  CreateProductRequestSchema,
  UpdateProductVariantRequestSchema,
  CreateProductImageRequestSchema,
} from "../src/lib/api/schemas";

test("admin forms preserve null associations, literal text, zero stock, and boolean values", () => {
  const fields: AdminField[] = [
    {
      key: "categoryId",
      label: "Category",
      type: "select",
      numeric: true,
      nullable: true,
    },
    {
      key: "description",
      label: "Description",
      type: "textarea",
      nullable: true,
    },
    { key: "stockQuantity", label: "Stock", type: "number" },
    { key: "active", label: "Active", type: "boolean" },
  ];
  assert.deepEqual(
    catalogFormValues(fields, {
      categoryId: "none",
      description: "none",
      stockQuantity: "0",
      active: "false",
    }),
    { categoryId: null, description: "none", stockQuantity: 0, active: false },
  );
  assert.equal(
    catalogFormValues(fields, { description: "   " }).description,
    null,
  );
  assert.equal(catalogFormValues(fields, { categoryId: "12" }).categoryId, 12);
  assert.ok(Number.isNaN(catalogFormValues(fields, {}).stockQuantity));
});

test("product form data validates against the API DTO without writing translated labels", () => {
  const input = catalogFormValues(
    [
      { key: "name", label: "Name" },
      { key: "slug", label: "Slug" },
      { key: "status", label: "Status", type: "select" },
      {
        key: "categoryId",
        label: "Category",
        type: "select",
        numeric: true,
        nullable: true,
      },
    ],
    {
      name: "  Test bracelet  ",
      slug: "test-bracelet",
      status: "DRAFT",
      categoryId: "none",
    },
  );
  assert.deepEqual(CreateProductRequestSchema.parse(input), {
    name: "Test bracelet",
    slug: "test-bracelet",
    status: "DRAFT",
    categoryId: null,
  });
  assert.equal(
    CreateProductRequestSchema.safeParse({ ...input, slug: "Invalid Slug" })
      .success,
    false,
  );
});

test("stock and price edits retain the version and reject invalid quantities", () => {
  const fields: AdminField[] = [
    { key: "price", label: "Price", type: "number" },
    { key: "stockQuantity", label: "Stock", type: "number" },
    { key: "active", label: "Active", type: "boolean" },
  ];
  const values = catalogFormValues(fields, {
    price: "1200.50",
    stockQuantity: "8",
    active: "true",
  });
  const update = {
    ...values,
    sku: "TEST-SKU",
    size: "16 cm",
    color: "Green",
    version: 3,
  };
  assert.equal(UpdateProductVariantRequestSchema.parse(update).version, 3);
  for (const quantity of ["", "-1", "1.5", "not-a-number"]) {
    const invalid = catalogFormValues(fields, {
      price: "10",
      stockQuantity: quantity,
      active: "true",
    });
    assert.equal(
      UpdateProductVariantRequestSchema.safeParse({ ...update, ...invalid })
        .success,
      false,
    );
  }
  assert.equal(
    UpdateProductVariantRequestSchema.safeParse({ ...update, price: 1.234 })
      .success,
    false,
  );
});

test("image forms support shared images and validate their parent and display order", () => {
  const fields: AdminField[] = [
    {
      key: "variantId",
      label: "Option",
      type: "select",
      numeric: true,
      nullable: true,
    },
    { key: "sortOrder", label: "Order", type: "number" },
  ];
  const values = catalogFormValues(fields, {
    variantId: "none",
    sortOrder: "0",
  });
  const input = {
    ...values,
    productId: 5,
    url: "https://example.com/photo.jpg",
    altText: "Test bracelet",
  };
  assert.equal(CreateProductImageRequestSchema.parse(input).variantId, null);
  assert.equal(
    CreateProductImageRequestSchema.safeParse({ ...input, sortOrder: -1 })
      .success,
    false,
  );
});
