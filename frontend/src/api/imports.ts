import { apiClient } from "./client";

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
};

export type ImportCreateOut = {
  import_id: number;
  file_name: string;
  status: string;
};

export type MappingFieldOption = {
  key: string;
  label: string;
};

export type ImportMappingFieldsOut = {
  import_id: number;
  csv_headers: string[];
  mapping_fields: MappingFieldOption[];
};

export type ImportMapping = {
  store_id: string;
  sku: string;
  product_name: string | null;
  price: string;
  date: string;
};

export type ImportStatusOut = {
  import_id: number;
  status: string;
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  sample_errors: Array<{
    row_number: number;
    store_id: string;
    sku: string;
    error_message: string;
  }>;
};

export async function uploadImportFile(
  file: File,
  uploadedBy?: string,
): Promise<ImportCreateOut> {
  const formData = new FormData();
  formData.append("file", file);
  if (uploadedBy) {
    formData.append("uploaded_by", uploadedBy);
  }
  const res = await apiClient.post<ImportCreateOut>(
    "/imports/upload",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    },
  );
  return res.data;
}

export async function getMappingFields(
  importId: number,
): Promise<ImportMappingFieldsOut> {
  const res = await apiClient.get<ImportMappingFieldsOut>(
    `/imports/${importId}/mapping-fields`,
  );
  return res.data;
}

export async function saveImportMapping(
  importId: number,
  mapping: ImportMapping,
): Promise<{ import_id: number; status: string }> {
  const res = await apiClient.post(`/imports/${importId}/mapping`, mapping);
  return res.data;
}

export async function startPreview(
  importId: number,
): Promise<{ import_id: number; status: string }> {
  const res = await apiClient.post(`/imports/${importId}/preview/start`);
  return res.data;
}

export async function getImportStatus(
  importId: number,
): Promise<ImportStatusOut> {
  const res = await apiClient.get<ImportStatusOut>(
    `/imports/${importId}/status`,
  );
  return res.data;
}

export async function finalizeImport(
  importId: number,
): Promise<{ import_id: number; status: string; inserted: number }> {
  const res = await apiClient.post(`/imports/${importId}/finalize`);
  return res.data;
}

export type Import = {
  id: number;
  file_name: string;
  status: string;
  uploaded_by: string | null;
  created_at: string;
};

export type StagingRow = {
  id: number;
  row_number: number;
  store_id: string | null;
  sku: string | null;
  product_name: string | null;
  price: string | null;
  date: string | null;
  status: string;
  error_message: string | null;
};

export async function listImports(): Promise<Import[]> {
  const res = await apiClient.get<Import[]>("/imports");
  return res.data;
}

export async function getImportById(importId: number): Promise<Import> {
  const res = await apiClient.get<Import>(`/imports/${importId}`);
  return res.data;
}

export async function getStagingData(
  importId: number,
  filters?: {
    store_id?: string;
    product_name?: string;
    status?: string;
    page?: number;
    page_size?: number;
  },
): Promise<Page<StagingRow>> {
  const res = await apiClient.get<Page<StagingRow>>(
    `/imports/${importId}/staging`,
    { params: filters },
  );
  return res.data;
}

export type ImportCleanupResult = {
  deleted_imports: number;
  deleted_staging_rows: number;
  deleted_files: number;
  cutoff_date: string;
};

export async function cleanupOldImports(
  days: number = 7,
): Promise<ImportCleanupResult> {
  const res = await apiClient.delete<ImportCleanupResult>("/imports/cleanup", {
    params: { days },
  });
  return res.data;
}
