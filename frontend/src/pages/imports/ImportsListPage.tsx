import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Spinner from "react-bootstrap/Spinner";
import Table from "react-bootstrap/Table";
import { listImports, type Import } from "../../api/imports";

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

export function ImportsListPage() {
  const navigate = useNavigate();
  const [imports, setImports] = useState<Import[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadImports();
  }, []);

  async function loadImports() {
    setLoading(true);
    setError(null);
    try {
      const data = await listImports();
      setImports(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load imports";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Import History</h1>
          <div className="text-muted">
            View all pricing imports and their status
          </div>
        </div>
        <Button variant="primary" onClick={() => navigate("/import")}>
          New Import
        </Button>
      </div>

      {error ? (
        <Alert variant="danger">
          <div className="fw-semibold mb-1">Couldn't load imports</div>
          <div className="small">{error}</div>
        </Alert>
      ) : loading ? (
        <div className="d-flex align-items-center gap-2 text-muted">
          <Spinner size="sm" />
          Loading imports…
        </div>
      ) : imports.length === 0 ? (
        <Alert variant="secondary" className="mb-0">
          No imports found. Start by creating a new import.
        </Alert>
      ) : (
        <Card className="shadow-sm">
          <Card.Body className="p-0">
            <Table responsive hover className="mb-0">
              <thead className="table-light">
                <tr>
                  <th style={{ width: "80px" }}>ID</th>
                  <th>File Name</th>
                  <th style={{ width: "180px" }}>Status</th>
                  <th style={{ width: "150px" }}>Uploaded By</th>
                  <th style={{ width: "180px" }}>Created At</th>
                  <th style={{ width: "120px" }} className="text-end">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {imports.map((imp) => (
                  <tr key={imp.id}>
                    <td className="text-muted">#{imp.id}</td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <div>📄</div>
                        <strong>{imp.file_name}</strong>
                      </div>
                    </td>
                    <td>
                      <Badge bg={getStatusVariant(imp.status)}>
                        {formatStatus(imp.status)}
                      </Badge>
                    </td>
                    <td className="text-muted">{imp.uploaded_by || "—"}</td>
                    <td className="text-muted">
                      {new Date(imp.created_at).toLocaleString()}
                    </td>
                    <td className="text-end">
                      <Button
                        variant="outline-primary"
                        size="sm"
                        onClick={() => navigate(`/imports/${imp.id}`)}
                      >
                        View Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card.Body>
        </Card>
      )}
    </>
  );
}
