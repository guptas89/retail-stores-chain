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
  created_at: string | null;
  updated_at: string | null;
};

export async function listProducts(params?: {
  store_id?: string;
  page?: number;
  page_size?: number;
}): Promise<Page<Product>> {
  const res = await apiClient.get<Page<Product>>("/products", { params });
  return res.data;
}
