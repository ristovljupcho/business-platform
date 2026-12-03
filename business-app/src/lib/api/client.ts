import type * as dto from "./types";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly detail: string,
  ) {
    super(detail);
    this.name = "ApiError";
  }
}

const baseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "/api").replace(
  /\/$/,
  "",
);

async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
  getToken?: () => Promise<string>,
): Promise<T> {
  const headers = new Headers();
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (getToken) headers.set("Authorization", `Bearer ${await getToken()}`);
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    credentials: "omit",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      problem?.detail || `Request failed (${response.status})`,
    );
  }
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function createShopApi(getToken?: () => Promise<string>) {
  const send = <T>(path: string, method = "GET", body?: unknown) =>
    request<T>(path, method, body, getToken);

  function resource<Response, Create, Update>(path: string) {
    return {
      list: () => send<Response[]>(path),
      get: (id: number) => send<Response>(`${path}/${id}`),
      create: (body: Create) => send<Response>(path, "POST", body),
      update: (id: number, body: Update) =>
        send<Response>(`${path}/${id}`, "PUT", body),
      delete: (id: number) => send<void>(`${path}/${id}`, "DELETE"),
    };
  }

  const addresses = "/account/billingAddresses";
  return {
    ensureAccount: () => send<void>("/account/profile", "PUT"),
    catalog: () => request<dto.CatalogResponse>("/catalog"),
    customerOrders: () => send<dto.CustomerOrderResponse[]>("/account/orders"),
    billingAddresses: {
      list: () => send<dto.BillingAddressResponse[]>(addresses),
      create: (body: dto.BillingAddressRequest) =>
        send<dto.BillingAddressResponse>(addresses, "POST", body),
      update: (id: number, body: dto.UpdateBillingAddressRequest) =>
        send<dto.BillingAddressResponse>(`${addresses}/${id}`, "PUT", body),
      delete: (id: number) => send<void>(`${addresses}/${id}`, "DELETE"),
    },
    categories: resource<
      dto.CategoryResponse,
      dto.CreateCategoryRequest,
      dto.UpdateCategoryRequest
    >("/categories"),
    products: resource<
      dto.ProductResponse,
      dto.CreateProductRequest,
      dto.UpdateProductRequest
    >("/products"),
    productVariants: resource<
      dto.ProductVariantResponse,
      dto.CreateProductVariantRequest,
      dto.UpdateProductVariantRequest
    >("/productVariants"),
    productImages: resource<
      dto.ProductImageResponse,
      dto.CreateProductImageRequest,
      dto.UpdateProductImageRequest
    >("/productImages"),
    shopOrders: resource<
      dto.ShopOrderResponse,
      dto.CreateShopOrderRequest,
      dto.UpdateShopOrderRequest
    >("/shopOrders"),
  };
}

export const shopApi = createShopApi();
