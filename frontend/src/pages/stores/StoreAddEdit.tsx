import { useEffect } from "react";
import { useFormik } from "formik";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import {
  createStore,
  updateStore,
  type Store,
  type StoreCreate,
  type StoreUpdate,
} from "../../api/stores";
import { useToast } from "../../contexts/ToastContext";

// List of countries for store location
const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "India",
  "Germany",
  "France",
  "Japan",
  "China",
  "Brazil",
  "Mexico",
  "Italy",
  "Spain",
  "Netherlands",
  "Singapore",
] as const;

// Store status options
const STORE_STATUSES = ["Active", "Closed"] as const;

type StoreAddEditProps = {
  show: boolean;
  onHide: () => void;
  onSuccess: (store: Store) => void;
  store?: Store | null;
};

interface FormValues {
  store_id: string;
  name: string;
  address: string;
  country: string;
  status: string;
}

export function StoreAddEdit({
  show,
  onHide,
  onSuccess,
  store,
}: StoreAddEditProps) {
  const isEditMode = !!store;
  const { showSuccess, showError } = useToast();

  const formik = useFormik<FormValues>({
    initialValues: {
      store_id: store?.store_id ?? "",
      name: store?.name ?? "",
      address: store?.address ?? "",
      country: store?.country ?? "",
      status: store?.status ?? "",
    },
    enableReinitialize: true,
    validate: (values) => {
      const errors: Partial<Record<keyof FormValues, string>> = {};
      if (!values.store_id.trim()) {
        errors.store_id = "Store ID is required";
      }
      if (!values.country.trim()) {
        errors.country = "Country is required";
      }
      return errors;
    },
    onSubmit: async (values, { setSubmitting, setStatus }) => {
      setStatus(null);
      try {
        let result: Store;
        if (isEditMode) {
          const payload: StoreUpdate = {
            name: values.name || null,
            address: values.address || null,
            country: values.country || null,
            status: values.status || null,
          };
          result = await updateStore(store!.store_id, payload);
          showSuccess(
            `Store "${result.name || result.store_id}" updated successfully!`,
          );
        } else {
          const payload: StoreCreate = {
            store_id: values.store_id,
            name: values.name || null,
            address: values.address || null,
            country: values.country,
            status: values.status || null,
          };
          result = await createStore(payload);
          showSuccess(
            `Store "${result.name || result.store_id}" created successfully!`,
          );
        }
        onSuccess(result);
        onHide();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to save store";
        setStatus(message);
        showError(message);
      } finally {
        setSubmitting(false);
      }
    },
  });

  // Reset form when modal closes
  useEffect(() => {
    if (!show) {
      formik.resetForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>{isEditMode ? "Edit Store" : "Add New Store"}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={formik.handleSubmit}>
        <Modal.Body>
          {formik.status && (
            <Alert variant="danger" className="mb-3">
              {formik.status}
            </Alert>
          )}

          <Form.Group className="mb-3">
            <Form.Label>
              Store ID <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="text"
              name="store_id"
              value={formik.values.store_id}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              disabled={isEditMode}
              isInvalid={formik.touched.store_id && !!formik.errors.store_id}
              placeholder="e.g., STORE001"
            />
            <Form.Control.Feedback type="invalid">
              {formik.errors.store_id}
            </Form.Control.Feedback>
            <Form.Text className="text-muted">
              {isEditMode
                ? "Store ID cannot be changed"
                : "Unique identifier for the store"}
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Store Name</Form.Label>
            <Form.Control
              type="text"
              name="name"
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="e.g., Downtown Branch"
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Address</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              name="address"
              value={formik.values.address}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="e.g., 123 Main St, City, State 12345"
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>
              Country <span className="text-danger">*</span>
            </Form.Label>
            <Form.Select
              name="country"
              value={formik.values.country}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              isInvalid={formik.touched.country && !!formik.errors.country}
            >
              <option value="">Select country...</option>
              {COUNTRIES.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </Form.Select>
            <Form.Control.Feedback type="invalid">
              {formik.errors.country}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Status</Form.Label>
            <Form.Select
              name="status"
              value={formik.values.status}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
            >
              <option value="">Select status...</option>
              {STORE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={onHide}
            disabled={formik.isSubmitting}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={formik.isSubmitting}
          >
            {formik.isSubmitting ? (
              <>
                <Spinner size="sm" className="me-2" />
                {isEditMode ? "Updating..." : "Creating..."}
              </>
            ) : isEditMode ? (
              "Update Store"
            ) : (
              "Create Store"
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
