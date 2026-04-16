import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import Spinner from "react-bootstrap/Spinner";
import Table from "react-bootstrap/Table";
import {
  getImportById,
  getStagingData,
  type Import,
  type Page,
  type StagingRow,
} from "../../api/imports";
import { listStores, type Store } from "../../api/stores";

function getStatusVariant(
  status: string,
): "primary" | "warning" | "success" | "danger" | "secondary" {
  if (status === "imported") return "success";
  if (status === "previewed") return "primary";
  if (status === "preview_processing" || status === "preview_queued")
    return "warning";
  if (status === "preview_failed") return "danger";
  if (status === "imported_with_errors") return "warning";
  return "secondary";
}

function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    uploaded: "Uploaded",
    mapped: "Mapped",
    preview_queued: "Preview Queued",
    preview_processing: "Processing",
    previewed: "Previewed",
    preview_failed: "Preview Failed",
    imported: "Imported",
    imported_with_errors: "Imported (Errors)",
  };
  return statusMap[status] || status;
}

export function ImportDetailPage() {
  const { importId } = useParams<{ importId: string }>();
  const navigate = useNavigate();

  const [importData, setImportData] = useState<Import | null>(null);
  const [stagingPage, setStagingPage] = useState<Page<StagingRow> | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingRows, setLoadingRows] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedStore, setSelectedStore] = useState<string>("");
  const [productNameFilter, setProductNameFilter] = useState<string>("");
  const [debouncedProductName, setDebouncedProductName] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Debounce product name filter
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedProductName(productNameFilter);
    }, 300);

    return () => clearTimeout(timer);
  }, [productNameFilter]);

  useEffect(() => {
    if (!importId) return;

    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const [impData, storesData] = await Promise.all([
          getImportById(Number(importId)),
          listStores({ page: 1, page_size: 200 }),
        ]);
        setImportData(impData);
        setStores(storesData.items);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load import details";
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [importId]);

  // Load staging data when filters or pagination change
  useEffect(() => {
    if (!importId || loading) return;

    async function loadStagingData() {
      setLoadingRows(true);
      try {
        const filters: {
          store_id?: string;
          product_name?: string;
          status?: string;
          page?: number;
          page_size?: number;
        } = {
          page,
          page_size: pageSize,
        };
        if (selectedStore) filters.store_id = selectedStore;
        if (debouncedProductName) filters.product_name = debouncedProductName;
        if (selectedStatus) filters.status = selectedStatus;

        const stagingData = await getStagingData(Number(importId), filters);
        setStagingPage(stagingData);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load staging data";
        setError(message);
      } finally {
        setLoadingRows(false);
      }
    }

    loadStagingData();
  }, [
    importId,
    selectedStore,
    debouncedProductName,
    selectedStatus,
    page,
    pageSize,
    loading,
  ]);

  if (!importId) {
    return (
      <Alert variant="danger" className="mb-0">
        Invalid import ID
      </Alert>
    );
  }

  if (loading) {
    return (
      <div className="d-flex align-items-center gap-2 text-muted">
        <Spinner size="sm" />
        Loading import details…
      </div>
    );
  }

  if (error || !importData) {
    return (
      <Alert variant="danger">
        <div className="fw-semibold mb-1">Couldn't load import</div>
        <div className="small">{error}</div>
      </Alert>
    );
  }

  const stagingRows = stagingPage?.items || [];
  const validCount = stagingRows.filter((r) => r.status === "valid").length;
  const errorCount = stagingRows.filter((r) => r.status === "error").length;
  const totalRows = stagingPage?.total || 0;

  return (
    <>
      <div className="mb-4">
        <Button
          variant="link"
          className="p-0 mb-2"
          onClick={() => navigate("/imports/history")}
        >
          ← Back to Imports
        </Button>
        <h1 className="h3 mb-1">Import Details #{importData.id}</h1>
        <p className="text-muted mb-0">
          View staging data and validation results
        </p>
      </div>

      <Card className="shadow-sm mb-4">
        <Card.Body>
          <div className="row g-3">
            <div className="col-md-4">
              <div className="text-muted small">File Name</div>
              <div className="fw-semibold">{importData.file_name}</div>
            </div>
            <div className="col-md-3">
              <div className="text-muted small">Status</div>
              <div>
                <Badge bg={getStatusVariant(importData.status)}>
                  {formatStatus(importData.status)}
                </Badge>
              </div>
            </div>
            <div className="col-md-2">
              <div className="text-muted small">Uploaded By</div>
              <div>{importData.uploaded_by || "—"}</div>
            </div>
            <div className="col-md-3">
              <div className="text-muted small">Created At</div>
              <div>{new Date(importData.created_at).toLocaleString()}</div>
            </div>
          </div>
        </Card.Body>
      </Card>

      {totalRows > 0 && (
        <Card className="shadow-sm mb-4 bg-light">
          <Card.Body>
            <div className="row g-3 text-center">
              <div className="col-md-4">
                <div className="text-muted small">Total Rows (Filtered)</div>
                <div className="h4 mb-0">{totalRows}</div>
              </div>
              <div className="col-md-4">
                <div className="text-muted small">
                  Valid Rows (Current Page)
                </div>
                <div className="h4 mb-0 text-success">{validCount}</div>
              </div>
              <div className="col-md-4">
                <div className="text-muted small">
                  Error Rows (Current Page)
                </div>
                <div className="h4 mb-0 text-danger">{errorCount}</div>
              </div>
            </div>
          </Card.Body>
        </Card>
      )}

      <Card className="shadow-sm">
        <Card.Header className="bg-white">
          <div className="d-flex flex-column gap-3">
            <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
              <h5 className="mb-0">Staging Data</h5>
              <div
                className="d-flex flex-column flex-md-row gap-2"
                style={{ minWidth: "550px" }}
              >
                <Form.Select
                  size="sm"
                  value={selectedStore}
                  onChange={(e) => {
                    setSelectedStore(e.target.value);
                    setPage(1);
                  }}
                  style={{ maxWidth: "180px" }}
                >
                  <option value="">All Stores</option>
                  {stores.map((store) => (
                    <option key={store.id} value={store.store_id}>
                      {store.name || store.store_id}
                    </option>
                  ))}
                </Form.Select>
                <Form.Select
                  size="sm"
                  value={selectedStatus}
                  onChange={(e) => {
                    setSelectedStatus(e.target.value);
                    setPage(1);
                  }}
                  style={{ maxWidth: "140px" }}
                >
                  <option value="">All Status</option>
                  <option value="valid">Valid</option>
                  <option value="error">Error</option>
                </Form.Select>
                <Form.Control
                  size="sm"
                  type="text"
                  placeholder="Filter by product name..."
                  value={productNameFilter}
                  onChange={(e) => {
                    setProductNameFilter(e.target.value);
                    setPage(1);
                  }}
                  style={{ maxWidth: "220px" }}
                />
              </div>
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="text-muted small">Rows per page:</span>
              <Form.Select
                size="sm"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                style={{ width: "auto" }}
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="30">30</option>
                <option value="40">40</option>
                <option value="50">50</option>
              </Form.Select>
              {stagingPage && (
                <span className="text-muted small ms-2">
                  Showing {(page - 1) * pageSize + 1} to{" "}
                  {Math.min(page * pageSize, totalRows)} of {totalRows} rows
                </span>
              )}
            </div>
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          {loadingRows ? (
            <div className="p-4 text-center">
              <Spinner size="sm" className="me-2" />
              <span className="text-muted">Loading rows...</span>
            </div>
          ) : stagingRows.length === 0 ? (
            <div className="p-4 text-center text-muted">
              No rows match the selected filters
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <Table
                responsive
                bordered
                hover
                size="sm"
                className="mb-0"
                style={{ minWidth: "1000px" }}
              >
                <thead className="table-light">
                  <tr>
                    <th style={{ width: "60px" }}>Row</th>
                    <th>Store ID</th>
                    <th>SKU</th>
                    <th>Product Name</th>
                    <th style={{ width: "100px" }}>Price</th>
                    <th style={{ width: "120px" }}>Date</th>
                    <th style={{ width: "90px" }}>Status</th>
                    <th>Error Message</th>
                  </tr>
                </thead>
                <tbody>
                  {stagingRows.map((row) => (
                    <tr key={row.id}>
                      <td className="text-muted text-center">
                        {row.row_number}
                      </td>
                      <td>{row.store_id || "—"}</td>
                      <td>{row.sku || "—"}</td>
                      <td>{row.product_name || "—"}</td>
                      <td className="text-end">
                        {row.price ? `$${row.price}` : "—"}
                      </td>
                      <td>{row.date || "—"}</td>
                      <td>
                        <Badge
                          bg={row.status === "valid" ? "success" : "danger"}
                        >
                          {row.status}
                        </Badge>
                      </td>
                      <td>
                        {row.error_message ? (
                          <span className="text-danger small">
                            {row.error_message}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
        {stagingPage && stagingPage.pages > 1 && (
          <Card.Footer className="bg-white">
            <div className="d-flex justify-content-between align-items-center">
              <Button
                variant="outline-secondary"
                size="sm"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <div className="d-flex gap-1">
                {Array.from({ length: stagingPage.pages }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === stagingPage.pages ||
                      Math.abs(p - page) <= 2,
                  )
                  .map((p, idx, arr) => {
                    const prevPage = arr[idx - 1];
                    const showEllipsis = prevPage && p - prevPage > 1;
                    return (
                      <div key={p} className="d-flex gap-1">
                        {showEllipsis && (
                          <span className="px-2 text-muted">...</span>
                        )}
                        <Button
                          variant={p === page ? "primary" : "outline-secondary"}
                          size="sm"
                          onClick={() => setPage(p)}
                          style={{ minWidth: "36px" }}
                        >
                          {p}
                        </Button>
                      </div>
                    );
                  })}
              </div>
              <Button
                variant="outline-secondary"
                size="sm"
                disabled={page === stagingPage.pages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </Card.Footer>
        )}
      </Card>
    </>
  );
}
