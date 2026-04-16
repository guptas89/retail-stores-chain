import { apiClient } from "./client";

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
};

export type Pricing = {
  id: number;
  store_id: string;
  product_id: number;
  sku: string;
  import_id: number | null;
  price: string;
  date: string;
  created_at: string | null;
};

export type PricingCreate = {
  store_id: string;
  sku: string;
  price: string;
  date: string;
};

export type PricingUpdate = {
  price?: string;
};

export async function listPricing(params: {
  store_id?: string;
  sku?: string;
  date?: string;
  page?: number;
  page_size?: number;
}): Promise<Page<Pricing>> {
  const res = await apiClient.get<Page<Pricing>>("/pricing", { params });
  return res.data;
}

export async function createPricing(data: PricingCreate): Promise<Pricing> {
  const res = await apiClient.post<Pricing>("/pricing", data);
  return res.data;
}

export async function updatePricing(
  id: number,
  data: PricingUpdate,
): Promise<Pricing> {
  const res = await apiClient.put<Pricing>(`/pricing/${id}`, data);
  return res.data;
}

export async function deletePricing(id: number): Promise<void> {
  await apiClient.delete(`/pricing/${id}`);
}
