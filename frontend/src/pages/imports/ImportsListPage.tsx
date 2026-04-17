import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import Spinner from "react-bootstrap/Spinner";
import Table from "react-bootstrap/Table";
import { useToast } from "../../contexts/ToastContext";
import {
  listImports,
  cleanupOldImports,
  type Import,
  type ImportCleanupResult,
} from "../../api/imports";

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
  const { showSuccess, showError } = useToast();
  const [imports, setImports] = useState<Import[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cleanup modal state
  const [showCleanupModal, setShowCleanupModal] = useState(false);
  const [cleanupDays, setCleanupDays] = useState(7);
  const [cleanupLoading, setCleanupLoading] = useState(false);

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

  async function handleCleanup() {
    setCleanupLoading(true);
    try {
      const result: ImportCleanupResult = await cleanupOldImports(cleanupDays);
      showSuccess(
        `Cleanup complete: ${result.deleted_imports} imports, ${result.deleted_staging_rows} staging rows, ${result.deleted_files} files deleted`,
      );
      setShowCleanupModal(false);
      // Reload imports list
      await loadImports();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to cleanup old imports";
      showError(message);
    } finally {
      setCleanupLoading(false);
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
        <div className="d-flex gap-2">
          <Button
            variant="outline-danger"
            onClick={() => setShowCleanupModal(true)}
          >
            🗑️ Cleanup Old Imports
          </Button>
          <Button variant="primary" onClick={() => navigate("/import")}>
            New Import
          </Button>
        </div>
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

      {/* Cleanup Modal */}
      <Modal
        show={showCleanupModal}
        onHide={() => setShowCleanupModal(false)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Cleanup Old Imports</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>
            Delete import records and staging data older than the specified
            number of days.
          </p>
          <Alert variant="info" className="small mb-3">
            <strong>Note:</strong> This will delete Import records, staging
            data, and uploaded files. Pricing records (business data) will be
            preserved.
          </Alert>
          <Form.Group>
            <Form.Label>Delete imports older than (days):</Form.Label>
            <Form.Control
              type="number"
              min={1}
              max={365}
              value={cleanupDays}
              onChange={(e) => setCleanupDays(parseInt(e.target.value) || 7)}
            />
            <Form.Text className="text-muted">
              Default: 7 days (Range: 1-365 days)
            </Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowCleanupModal(false)}
            disabled={cleanupLoading}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleCleanup}
            disabled={cleanupLoading}
          >
            {cleanupLoading ? (
              <>
                <Spinner size="sm" className="me-2" />
                Cleaning up...
              </>
            ) : (
              "Delete Old Imports"
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
