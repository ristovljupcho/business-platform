import { delay, http, HttpResponse } from "msw";
import * as schemas from "../lib/api/schemas";
import type * as dto from "../lib/api/types";
import { database as db, fail, MockError } from "./database";
import type { MockData } from "./seedData";

const resources = {
  categories: [
    schemas.CreateCategoryRequestSchema,
    schemas.UpdateCategoryRequestSchema,
  ],
  products: [
    schemas.CreateProductRequestSchema,
    schemas.UpdateProductRequestSchema,
  ],
  productVariants: [
    schemas.CreateProductVariantRequestSchema,
    schemas.UpdateProductVariantRequestSchema,
  ],
  productImages: [
    schemas.CreateProductImageRequestSchema,
    schemas.UpdateProductImageRequestSchema,
  ],
  shopOrders: [
    schemas.CreateShopOrderRequestSchema,
    schemas.UpdateShopOrderRequestSchema,
  ],
} as const;

function validateCatalog(
  resource: keyof MockData,
  body: Record<string, unknown>,
  id?: number,
) {
  if (resource === "products" && body.categoryId != null)
    db.find("categories", Number(body.categoryId));
  if (
    (resource === "products" || resource === "categories") &&
    db.data[resource].some((row) => row.id !== id && row.slug === body.slug)
  )
    fail(409, "Slug is already in use.");
  if (resource === "productVariants" || resource === "productImages") {
    const productId =
      id === undefined
        ? Number(body.productId)
        : (db.find(resource, id) as dto.ProductVariantResponse).productId;
    db.find("products", productId);
    if (
      resource === "productVariants" &&
      db.data.productVariants.some(
        (row) =>
          row.id !== id &&
          (row.sku === body.sku ||
            (row.productId === productId &&
              row.size === body.size &&
              row.color === body.color)),
      )
    )
      fail(409, "SKU or size/color combination is already in use.");
    if (
      resource === "productImages" &&
      body.variantId != null &&
      db.find("productVariants", Number(body.variantId)).productId !== productId
    )
      fail(400, "Image variant must belong to the same product.");
  }
}

function deleteCatalog(resource: keyof MockData, id: number) {
  db.find(resource, id);
  const referenced =
    resource === "categories"
      ? db.data.products.some((row) => row.categoryId === id)
      : resource === "products"
        ? [...db.data.productVariants, ...db.data.productImages].some(
            (row) => row.productId === id,
          )
        : resource === "productVariants"
          ? db.data.productImages.some((row) => row.variantId === id) ||
            db.data.shopOrders.some((order) =>
              order.items.some((item) => item.variantId === id),
            )
          : false;
  if (referenced) fail(409, "This record is referenced by another record.");
  const rows = db.data[resource];
  rows.splice(
    rows.findIndex((row) => row.id === id),
    1,
  );
}

export const handlers = Object.entries(resources).flatMap(
  ([name, validators]) => {
    const resource = name as keyof MockData;

    return ["", "/:id"].map((suffix) =>
      http.all(`*/api/${resource}${suffix}`, async ({ request, params }) => {
        await delay(150);
        try {
          const id = params.id === undefined ? undefined : Number(params.id);
          if (id !== undefined && (!Number.isSafeInteger(id) || id < 1))
            fail(400, "Invalid id.");
          if (request.method === "GET") {
            return HttpResponse.json(
              id === undefined
                ? db.data[resource].filter(
                    (row) =>
                      resource !== "shopOrders" || !db.archived.has(row.id),
                  )
                : db.find(resource, id),
            );
          }
          if (request.method === "DELETE" && id !== undefined) {
            if (resource === "shopOrders") db.deleteOrder(id);
            else deleteCatalog(resource, id);

            return new HttpResponse(null, { status: 204 });
          }
          if (
            (request.method !== "POST" || id !== undefined) &&
            (request.method !== "PUT" || id === undefined)
          )
            fail(405, "Method not allowed.");
          const schema = validators[request.method === "POST" ? 0 : 1];
          const payload = await request
            .json()
            .catch(() => fail(400, "Invalid JSON."));
          const parsed = schema.safeParse(payload);
          if (!parsed.success)
            fail(
              400,
              parsed.error.issues
                .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
                .join("; "),
            );
          const body = parsed.data;
          let result;
          if (resource === "shopOrders") {
            result =
              id === undefined
                ? db.createOrder(body as dto.CreateShopOrderRequest)
                : db.updateOrder(id, body as dto.UpdateShopOrderRequest);
          } else {
            const fields = body as unknown as Record<string, unknown>;
            if (
              resource === "products" &&
              id === undefined &&
              fields.status == null
            )
              fields.status = "DRAFT";
            const old = id === undefined ? undefined : db.find(resource, id);
            if (old && old.version !== fields.version)
              fail(409, "Record changed. Reload before saving.");
            validateCatalog(resource, fields, id);
            const defaults =
              resource === "products"
                ? { description: null, categoryId: null, status: "DRAFT" }
                : resource === "productImages"
                  ? { variantId: null }
                  : {};
            if (old) {
              Object.assign(old, defaults, fields);
              db.touch(old);
              result = old;
            } else {
              const now = new Date().toISOString();
              result = {
                ...defaults,
                ...fields,
                id: db.nextId(resource),
                version: 0,
                createdAt: now,
                updatedAt: now,
              };
              // Each resource's generated validator has already established the DTO shape.
              (db.data[resource] as unknown[]).push(result);
            }
          }

          return HttpResponse.json(result, {
            status: id === undefined ? 201 : 200,
            headers:
              id === undefined
                ? { Location: `/api/${resource}/${result.id}` }
                : undefined,
          });
        } catch (error) {
          if (!(error instanceof MockError)) throw error;

          return HttpResponse.json(
            {
              type: "about:blank",
              title: error.status === 409 ? "Conflict" : "Request failed",
              status: error.status,
              detail: error.message,
            },
            {
              status: error.status,
              headers: { "Content-Type": "application/problem+json" },
            },
          );
        }
      }),
    );
  },
);
