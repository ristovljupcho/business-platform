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
): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    credentials: "include",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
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

function resource<Response, Create, Update>(path: string) {
  return {
    list: () => request<Response[]>(path),
    get: (id: number) => request<Response>(`${path}/${id}`),
    create: (body: Create) => request<Response>(path, "POST", body),
    update: (id: number, body: Update) =>
      request<Response>(`${path}/${id}`, "PUT", body),
    delete: (id: number) => request<void>(`${path}/${id}`, "DELETE"),
  };
}

export const shopApi = {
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
