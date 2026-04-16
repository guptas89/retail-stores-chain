import { useState, useEffect } from "react";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import Card from "react-bootstrap/Card";
import Table from "react-bootstrap/Table";
import {
  getMappingFields,
  saveImportMapping,
  type ImportMapping,
} from "../../../api/imports";
import { useImportContext } from "../../../contexts/ImportContext";
import { useToast } from "../../../contexts/ToastContext";

export function Step2Mapping() {
  const { importId, setMapping, setCurrentStep } = useImportContext();
  const { showSuccess, showError } = useToast();

  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [availableFields, setAvailableFields] = useState<
    Array<{ key: string; label: string }>
  >([]);
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({
    store_id: "",
    sku: "",
    product_name: "",
    price: "",
    date: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!importId) return;

    async function loadMappingFields() {
      setLoading(true);
      setError(null);
      try {
        const data = await getMappingFields(importId);
        setCsvHeaders(data.csv_headers);
        setAvailableFields(data.mapping_fields);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load mapping fields";
        setError(message);
        showError(message);
      } finally {
        setLoading(false);
      }
    }

    loadMappingFields();
  }, [importId, showError]);

  function handleFieldChange(targetField: string, csvColumn: string) {
    setFieldMapping((prev) => ({ ...prev, [targetField]: csvColumn }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Validate required fields
    const required = ["store_id", "sku", "price", "date"];
    const missing = required.filter((field) => !fieldMapping[field]);
    if (missing.length > 0) {
      setError(
        `Please map the following required fields: ${missing.join(", ")}`,
      );
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const mapping: ImportMapping = {
        store_id: fieldMapping.store_id,
        sku: fieldMapping.sku,
        product_name: fieldMapping.product_name || null,
        price: fieldMapping.price,
        date: fieldMapping.date,
      };

      await saveImportMapping(importId!, mapping);
      setMapping(mapping);
      showSuccess("Field mapping saved successfully!");
      setCurrentStep(3);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save mapping";
      setError(message);
      showError(message);
    } finally {
      setSaving(false);
    }
  }

  function handleBack() {
    setCurrentStep(1);
  }

  if (loading) {
    return (
      <Card className="shadow-sm">
        <Card.Body className="text-center py-5">
          <Spinner />
          <div className="mt-3 text-muted">Loading field mapping...</div>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm">
      <Card.Body>
        <h5 className="mb-3">Step 2: Map CSV Columns to Fields</h5>
        <p className="text-muted mb-4">
          Map your CSV columns to the corresponding data fields. Fields marked
          with <span className="text-danger">*</span> are required.
        </p>

        {error && (
          <Alert variant="danger" className="mb-3">
            {error}
          </Alert>
        )}

        <Form onSubmit={handleSubmit}>
          <Table responsive bordered className="mb-4">
            <thead className="table-light">
              <tr>
                <th style={{ width: "40%" }}>Target Field</th>
                <th>CSV Column</th>
              </tr>
            </thead>
            <tbody>
              {availableFields.map((field) => {
                const isRequired = [
                  "store_id",
                  "sku",
                  "price",
                  "date",
                ].includes(field.key);
                return (
                  <tr key={field.key}>
                    <td>
                      <strong>{field.label}</strong>
                      {isRequired && (
                        <span className="text-danger ms-1">*</span>
                      )}
                    </td>
                    <td>
                      <Form.Select
                        value={fieldMapping[field.key] || ""}
                        onChange={(e) =>
                          handleFieldChange(field.key, e.target.value)
                        }
                        required={isRequired}
                      >
                        <option value="">-- Select Column --</option>
                        {csvHeaders.map((header) => (
                          <option key={header} value={header}>
                            {header}
                          </option>
                        ))}
                      </Form.Select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>

          <div className="d-flex gap-2">
            <Button variant="secondary" onClick={handleBack} disabled={saving}>
              Back
            </Button>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Saving...
                </>
              ) : (
                "Save & Continue"
              )}
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}
