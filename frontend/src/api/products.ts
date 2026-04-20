import { apiClient } from "./client";

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
};

export type Product = {
  id: number;
  sku: string;
  product_name: string | null;
  store_id: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type ProductCreate = {
  sku: string;
  product_name?: string | null;
  store_id?: string | null;
};

export type ProductUpdate = {
  product_name?: string | null;
  store_id?: string | null;
};

export async function listProducts(params?: {
  store_id?: string;
  page?: number;
  page_size?: number;
}): Promise<Page<Product>> {
  const res = await apiClient.get<Page<Product>>("/products", { params });
  return res.data;
}

export async function getProduct(sku: string): Promise<Product> {
  const res = await apiClient.get<Product>(`/products/${sku}`);
  return res.data;
}

export async function createProduct(data: ProductCreate): Promise<Product> {
  const res = await apiClient.post<Product>("/products", data);
  return res.data;
}

export async function updateProduct(
  sku: string,
  data: ProductUpdate,
): Promise<Product> {
  const res = await apiClient.put<Product>(`/products/${sku}`, data);
  return res.data;
}

export async function deleteProduct(sku: string): Promise<void> {
  await apiClient.delete(`/products/${sku}`);
}
