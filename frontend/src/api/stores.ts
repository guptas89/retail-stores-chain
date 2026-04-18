import { apiClient } from "./client";

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
};

export type Store = {
  id: number;
  store_id: string;
  name: string | null;
  address: string | null;
  country: string;
  status: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export async function listStores(params?: {
  country?: string;
  page?: number;
  page_size?: number;
}): Promise<Page<Store>> {
  const res = await apiClient.get<Page<Store>>("/stores", { params });
  return res.data;
}

export async function getStore(storeId: string): Promise<Store> {
  const res = await apiClient.get<Store>(
    `/stores/${encodeURIComponent(storeId)}`,
  );
  return res.data;
}

export type StoreCreate = {
  store_id: string;
  name?: string | null;
  address?: string | null;
  country: string;
  status?: string | null;
  created_by?: string | null;
  updated_by?: string | null;
};

export type StoreUpdate = {
  name?: string | null;
  address?: string | null;
  country?: string | null;
  status?: string | null;
  updated_by?: string | null;
};

export async function createStore(payload: StoreCreate): Promise<Store> {
  const res = await apiClient.post<Store>("/stores", payload);
  return res.data;
}

export async function updateStore(
  storeId: string,
  payload: StoreUpdate,
): Promise<Store> {
  const res = await apiClient.put<Store>(
    `/stores/${encodeURIComponent(storeId)}`,
    payload,
  );
  return res.data;
}

export async function deleteStore(storeId: string): Promise<void> {
  await apiClient.delete(`/stores/${encodeURIComponent(storeId)}`);
}
