import { useState, useEffect, useRef } from "react";
import Button from "react-bootstrap/Button";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import Card from "react-bootstrap/Card";
import Table from "react-bootstrap/Table";
import ProgressBar from "react-bootstrap/ProgressBar";
import Badge from "react-bootstrap/Badge";
import {
  startPreview,
  getImportStatus,
  finalizeImport,
  type ImportStatusOut,
} from "../../../api/imports";
import { useImportContext } from "../../../contexts/ImportContext";
import { useToast } from "../../../contexts/ToastContext";

export function Step3Preview() {
  const { importId, setCurrentStep } = useImportContext();
  const { showSuccess, showError } = useToast();

  const [status, setStatus] = useState<ImportStatusOut | null>(null);
  const [processing, setProcessing] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Track which import we've started to prevent duplicate API calls
  // (React Strict Mode in dev can cause useEffect to run twice)
  const startedImportId = useRef<number | null>(null);

  useEffect(() => {
    if (!importId) return;

    // Prevent duplicate preview/start calls for the same import
    if (startedImportId.current === importId) {
      // If we already started this import, just check its status without calling /start again
      let cancelled = false;
      let pollInterval: ReturnType<typeof setInterval> | null = null;
      let isComplete = false;

      setProcessing(true);
      setError(null);

      // Start polling immediately without calling /start
      pollInterval = setInterval(async () => {
        if (isComplete) return;

        try {
          const statusData = await getImportStatus(importId);
          if (!cancelled) {
            setStatus(statusData);
            if (
              statusData.status === "previewed" ||
              statusData.status === "preview_failed"
            ) {
              isComplete = true;
              if (pollInterval) {
                clearInterval(pollInterval);
                pollInterval = null;
              }
              setProcessing(false);
              if (statusData.status === "preview_failed") {
                setError(
                  "Preview validation failed. Please check the errors below.",
                );
              }
            }
          }
        } catch (err) {
          if (!cancelled) {
            console.error("Polling error:", err);
          }
        }
      }, 1500);

      return () => {
        cancelled = true;
        isComplete = true;
        if (pollInterval) clearInterval(pollInterval);
      };
    }

    startedImportId.current = importId;

    let cancelled = false;
    let pollInterval: ReturnType<typeof setInterval> | null = null;
    let isComplete = false;

    async function initiatePreview() {
      setProcessing(true);
      setError(null);
      try {
        await startPreview(importId);

        console.log("Preview started, beginning to poll...");

        // Start polling
        pollInterval = setInterval(async () => {
          if (isComplete) return; // Skip if already complete

          try {
            const statusData = await getImportStatus(importId);
            console.log("Poll result:", statusData);
            if (!cancelled) {
              setStatus(statusData);
              // Stop polling when processing is complete
              if (
                statusData.status === "previewed" ||
                statusData.status === "preview_failed"
              ) {
                isComplete = true;
                if (pollInterval) {
                  clearInterval(pollInterval);
                  pollInterval = null;
                }
                setProcessing(false);
                if (statusData.status === "preview_failed") {
                  setError(
                    "Preview validation failed. Please check the errors below.",
                  );
                }
              }
            }
          } catch (err) {
            if (!cancelled) {
              console.error("Polling error:", err);
            }
          }
        }, 1500); // Poll every 1.5 seconds
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to start preview";
        if (!cancelled) {
          setError(message);
          showError(message);
          setProcessing(false);
        }
      }
    }

    initiatePreview();

    return () => {
      cancelled = true;
      isComplete = true;
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [importId, showError]);

  async function handleFinalize() {
    if (!importId) return;

    setFinalizing(true);
    setError(null);

    try {
      await finalizeImport(importId);
      showSuccess("Import finalized successfully!");
      setCurrentStep(4);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to finalize import";
      setError(message);
      showError(message);
    } finally {
      setFinalizing(false);
    }
  }

  function handleBack() {
    setCurrentStep(2);
  }

  const isComplete = status?.status === "previewed";
  const isFailed = status?.status === "preview_failed";
  const isProcessing =
    status?.status === "preview_processing" ||
    status?.status === "preview_queued";
  const hasValidRows = status && status.valid_rows > 0;
  const hasErrors = status && status.error_rows > 0;

  return (
    <Card className="shadow-sm">
      <Card.Body>
        <h5 className="mb-3">Step 3: Preview & Validation</h5>
        <p className="text-muted mb-4">
          Validating your import data. This may take a few moments...
        </p>

        {error && (
          <Alert variant="danger" className="mb-3">
            {error}
          </Alert>
        )}

        {processing && !status && (
          <div className="text-center py-4">
            <Spinner animation="border" />
            <div className="mt-3 text-muted">
              Processing and validating data...
            </div>
            <div className="small text-muted">
              Please wait while we validate your import.
            </div>
          </div>
        )}

        {status && (
          <>
            <Card className="mb-4 bg-light">
              <Card.Body>
                <div className="row g-3">
                  <div className="col-md-3">
                    <div className="text-muted small">Total Rows</div>
                    <div className="h4 mb-0">{status.total_rows}</div>
                  </div>
                  <div className="col-md-3">
                    <div className="text-muted small">Valid Rows</div>
                    <div className="h4 mb-0 text-success">
                      {status.valid_rows}
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="text-muted small">Error Rows</div>
                    <div className="h4 mb-0 text-danger">
                      {status.error_rows}
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="text-muted small">Status</div>
                    <div className="mt-1">
                      {(processing || isProcessing) && (
                        <Badge bg="warning">
                          <Spinner
                            size="sm"
                            className="me-1"
                            animation="border"
                            style={{
                              width: "12px",
                              height: "12px",
                              borderWidth: "1px",
                            }}
                          />
                          Processing
                        </Badge>
                      )}
                      {isComplete && <Badge bg="success">Complete</Badge>}
                      {isFailed && <Badge bg="danger">Failed</Badge>}
                    </div>
                  </div>
                </div>

                {status.total_rows > 0 && (
                  <div className="mt-3">
                    <ProgressBar className="mb-1" style={{ height: "8px" }}>
                      <ProgressBar
                        variant="success"
                        now={(status.valid_rows / status.total_rows) * 100}
                        key={1}
                      />
                      <ProgressBar
                        variant="danger"
                        now={(status.error_rows / status.total_rows) * 100}
                        key={2}
                      />
                    </ProgressBar>
                    <div className="small text-muted">
                      {((status.valid_rows / status.total_rows) * 100).toFixed(
                        1,
                      )}
                      % valid
                    </div>
                  </div>
                )}
              </Card.Body>
            </Card>

            {(processing || isProcessing) && (
              <Alert variant="info" className="mb-4">
                <div className="d-flex align-items-center gap-2">
                  <Spinner size="sm" />
                  <div>
                    <strong>Validation in progress...</strong>
                    <div className="small mt-1">
                      The system is processing your data in batches and
                      validating each row. This will complete automatically.
                    </div>
                  </div>
                </div>
              </Alert>
            )}

            {hasErrors && status.sample_errors.length > 0 && (
              <div className="mb-4">
                <h6 className="mb-3">Sample Errors (showing up to 25)</h6>
                <Table responsive bordered hover size="sm">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: "80px" }}>Row</th>
                      <th>Store ID</th>
                      <th>SKU</th>
                      <th>Error Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {status.sample_errors.map((err, idx) => (
                      <tr key={idx}>
                        <td className="text-muted">{err.row_number}</td>
                        <td>{err.store_id}</td>
                        <td>{err.sku}</td>
                        <td className="text-danger">{err.error_message}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}

            {isComplete && !hasValidRows && (
              <Alert variant="warning">
                No valid rows to import. Please correct the errors and try
                again.
              </Alert>
            )}

            {isComplete && hasValidRows && (
              <Alert variant="success">
                <div className="fw-semibold">Validation Complete!</div>
                <div className="small">
                  {status.valid_rows} row{status.valid_rows !== 1 ? "s" : ""}{" "}
                  ready to import.
                  {hasErrors &&
                    ` ${status.error_rows} row${status.error_rows !== 1 ? "s" : ""} will be skipped due to errors.`}
                </div>
              </Alert>
            )}
          </>
        )}

        <div className="d-flex gap-2">
          <Button
            variant="secondary"
            onClick={handleBack}
            disabled={processing || finalizing}
          >
            Back
          </Button>
          {isComplete && hasValidRows && (
            <Button
              variant="primary"
              onClick={handleFinalize}
              disabled={finalizing}
            >
              {finalizing ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Finalizing...
                </>
              ) : (
                `Finalize Import (${status?.valid_rows} rows)`
              )}
            </Button>
          )}
        </div>
      </Card.Body>
    </Card>
  );
}
