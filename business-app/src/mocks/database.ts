import type { MockData } from "./seedData";
import { jewellerySeed as seedData } from "./jewellerySeed";
import type {
  CreateShopOrderRequest,
  ShopOrderResponse,
  UpdateShopOrderRequest,
  OrderItemRequest,
} from "../lib/api/types";

export class MockError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function fail(status: number, message: string): never {
  throw new MockError(status, message);
}

export function createDatabase() {
  let data: MockData = structuredClone(seedData);
  const archived = new Set<number>();
  const counters = new Map<string, number>();

  function nextId(resource: keyof MockData | "orderItems") {
    const ids =
      resource === "orderItems"
        ? data.shopOrders.flatMap((order) => order.items.map((item) => item.id))
        : data[resource].map((row) => row.id);
    const next = Math.max(counters.get(resource) ?? 0, ...ids, 0) + 1;
    counters.set(resource, next);

    return next;
  }

  function find<K extends keyof MockData>(
    resource: K,
    id: number,
  ): MockData[K][number] {
    const row = data[resource].find(
      (item) =>
        item.id === id && !(resource === "shopOrders" && archived.has(id)),
    );
    if (!row) fail(404, `${resource} with id ${id} not found.`);

    return row;
  }

  function touch(row: { version: number; updatedAt: string }) {
    row.version++;
    row.updatedAt = new Date().toISOString();
  }

  function reconcile(order: ShopOrderResponse, requests: OrderItemRequest[]) {
    if (
      new Set(requests.map((item) => item.variantId)).size !== requests.length
    )
      fail(400, "Duplicate variants are not allowed.");
    const existing = new Map(order.items.map((item) => [item.variantId, item]));
    const desired = new Map(
      requests.map((item) => [item.variantId, item.quantity]),
    );
    // Validate the whole operation before touching stock, like a server transaction.
    for (const id of new Set([...existing.keys(), ...desired.keys()])) {
      const variant = find("productVariants", id);
      const previous = existing.get(id)?.quantity ?? 0;
      const quantity = desired.get(id) ?? 0;
      const remaining = variant.stockQuantity + previous - quantity;
      if (remaining < 0 || remaining > 2147483647)
        fail(409, "Insufficient stock or stock limit exceeded.");
      if (
        quantity > previous &&
        (!variant.active ||
          find("products", variant.productId).status !== "ACTIVE")
      )
        fail(409, "This variant is unavailable.");
    }
    for (const id of new Set([...existing.keys(), ...desired.keys()])) {
      const variant = find("productVariants", id);
      const quantity =
        variant.stockQuantity +
        (existing.get(id)?.quantity ?? 0) -
        (desired.get(id) ?? 0);
      if (variant.stockQuantity !== quantity) {
        variant.stockQuantity = quantity;
        touch(variant);
      }
    }
    order.items = requests.map(({ variantId, quantity }) => {
      const variant = find("productVariants", variantId);
      const product = find("products", variant.productId);
      const old = existing.get(variantId);
      const now = new Date().toISOString();
      const item = old ?? {
        id: nextId("orderItems"),
        variantId,
        productName: product.name,
        variantDescription: `${variant.size} / ${variant.color}`,
        sku: variant.sku,
        unitPrice: variant.price,
        quantity,
        lineTotal: 0,
        createdAt: now,
        updatedAt: now,
        version: 0,
      };
      if (old && old.quantity !== quantity) touch(item);
      item.quantity = quantity;
      item.lineTotal = (Math.round(item.unitPrice * 100) * quantity) / 100;

      return item;
    });
    order.subtotal =
      order.items.reduce(
        (total, item) => total + Math.round(item.lineTotal * 100),
        0,
      ) / 100;
    order.total =
      (Math.round(order.subtotal * 100) + Math.round(order.shippingFee * 100)) /
      100;
  }

  function restore(order: ShopOrderResponse) {
    for (const item of order.items) {
      if (
        find("productVariants", item.variantId).stockQuantity + item.quantity >
        2147483647
      )
        fail(409, "Stock limit exceeded.");
    }
    for (const item of order.items) {
      const variant = find("productVariants", item.variantId);
      variant.stockQuantity += item.quantity;
      touch(variant);
    }
  }

  function createOrder(request: CreateShopOrderRequest) {
    if (
      data.shopOrders.some((order) => order.checkoutKey === request.checkoutKey)
    )
      fail(409, "Checkout key already exists.");
    const now = new Date().toISOString();
    const order: ShopOrderResponse = {
      ...request,
      userId: null,
      email: request.email ?? null,
      addressLine2: request.addressLine2 ?? null,
      notes: request.notes ?? null,
      id: nextId("shopOrders"),
      orderNumber: crypto.randomUUID(),
      status: "PLACED",
      paymentMethod: "CASH_ON_DELIVERY",
      paymentStatus: "UNPAID",
      currency: "MKD",
      shippingFee: 0,
      subtotal: 0,
      total: 0,
      items: [],
      version: 0,
      createdAt: now,
      updatedAt: now,
    };
    reconcile(order, request.items);
    data.shopOrders.push(order);

    return order;
  }

  function updateOrder(id: number, request: UpdateShopOrderRequest) {
    const order = find("shopOrders", id);
    if (order.version !== request.version)
      fail(409, "Order changed. Reload before saving.");
    const transitions = {
      PLACED: ["CONFIRMED", "CANCELLED"],
      CONFIRMED: ["COMPLETED", "CANCELLED"],
      COMPLETED: [],
      CANCELLED: [],
    };
    if (
      request.status !== order.status &&
      !(transitions[order.status] as string[]).includes(request.status)
    )
      fail(409, "Invalid order status transition.");
    if (
      (request.paymentStatus === "PAID" && request.status !== "COMPLETED") ||
      (order.paymentStatus === "PAID" && request.paymentStatus !== "PAID")
    )
      fail(409, "Invalid payment status transition.");
    if (request.items != null) {
      if (
        order.status !== "PLACED" ||
        request.status !== "PLACED" ||
        order.paymentStatus !== "UNPAID"
      )
        fail(409, "Items can only be edited on a placed, unpaid order.");
      reconcile(order, request.items);
    }
    if (request.status === "CANCELLED" && order.status !== "CANCELLED")
      restore(order);
    Object.assign(order, {
      status: request.status,
      paymentStatus: request.paymentStatus,
      notes: request.notes ?? null,
    });
    touch(order);

    return order;
  }

  function deleteOrder(id: number) {
    const order = find("shopOrders", id);
    if (order.status === "COMPLETED" || order.paymentStatus === "PAID")
      fail(409, "Completed or paid orders cannot be deleted.");
    if (order.status !== "CANCELLED") {
      restore(order);
      order.status = "CANCELLED";
      touch(order);
    }
    archived.add(id);
  }

  return {
    get data() {
      return data;
    },
    archived,
    find,
    nextId,
    touch,
    createOrder,
    updateOrder,
    deleteOrder,
    reset() {
      data = structuredClone(seedData);
      archived.clear();
      counters.clear();
    },
  };
}

export const database = createDatabase();
