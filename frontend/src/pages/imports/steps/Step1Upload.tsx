import { useState } from "react";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import Card from "react-bootstrap/Card";
import { uploadImportFile } from "../../../api/imports";
import { useImportContext } from "../../../contexts/ImportContext";
import { useToast } from "../../../contexts/ToastContext";

export function Step1Upload() {
  const { setImportId, setFileName, setCurrentStep } = useImportContext();
  const { showSuccess, showError } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please select a CSV file");
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const result = await uploadImportFile(file);
      setImportId(result.import_id);
      setFileName(result.file_name);
      showSuccess("File uploaded successfully!");
      setCurrentStep(2);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to upload file";
      setError(message);
      showError(message);
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = e.target.files?.[0];
    setFile(selectedFile || null);
    setError(null);
  }

  return (
    <Card className="shadow-sm">
      <Card.Body>
        <h5 className="mb-3">Step 1: Upload CSV File</h5>
        <p className="text-muted mb-4">
          Upload a CSV file containing pricing data. The file should include
          columns for store ID, SKU, price, and date.
        </p>

        {error && (
          <Alert variant="danger" className="mb-3">
            {error}
          </Alert>
        )}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-4">
            <Form.Label>Select CSV File</Form.Label>
            <Form.Control
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              disabled={uploading}
              required
            />
            <Form.Text className="text-muted">
              Supported format: .csv files only
            </Form.Text>
          </Form.Group>

          {file && (
            <Alert variant="info" className="mb-4">
              <div className="d-flex align-items-center gap-2">
                <div>📄</div>
                <div>
                  <strong>{file.name}</strong>
                  <div className="small text-muted">
                    {(file.size / 1024).toFixed(2)} KB
                  </div>
                </div>
              </div>
            </Alert>
          )}

          <div className="d-flex gap-2">
            <Button
              variant="primary"
              type="submit"
              disabled={uploading || !file}
            >
              {uploading ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Uploading...
                </>
              ) : (
                "Upload & Continue"
              )}
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}
