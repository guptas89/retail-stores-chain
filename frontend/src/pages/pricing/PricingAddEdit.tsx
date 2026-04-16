import { useEffect } from "react";
import { useFormik } from "formik";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import Spinner from "react-bootstrap/Spinner";
import {
  createPricing,
  updatePricing,
  type Pricing,
  type PricingCreate,
  type PricingUpdate,
} from "../../api/pricing";
import { useToast } from "../../contexts/ToastContext";

type PricingAddEditProps = {
  show: boolean;
  onHide: () => void;
  onSuccess: () => void;
  storeId: string;
  sku: string;
  pricing?: Pricing | null;
};

interface FormValues {
  price: string;
  date: string;
}

export function PricingAddEdit({
  show,
  onHide,
  onSuccess,
  storeId,
  sku,
  pricing,
}: PricingAddEditProps) {
  const { showSuccess, showError } = useToast();
  const isEdit = !!pricing;

  const formik = useFormik<FormValues>({
    initialValues: {
      price: pricing?.price ?? "",
      date: pricing?.date ?? new Date().toISOString().split("T")[0],
    },
    enableReinitialize: true,
    validate: (values) => {
      const errors: Partial<Record<keyof FormValues, string>> = {};
      if (!values.price) {
        errors.price = "Price is required";
      } else if (parseFloat(values.price) < 0) {
        errors.price = "Price must be non-negative";
      }
      if (!values.date) {
        errors.date = "Date is required";
      }
      return errors;
    },
    onSubmit: async (values, { setSubmitting, setStatus }) => {
      setStatus(null);
      try {
        if (isEdit && pricing) {
          const data: PricingUpdate = {};
          if (values.price !== pricing.price) data.price = values.price;
          // Note: Date cannot be updated per backend schema

          await updatePricing(pricing.id, data);
          showSuccess("Pricing updated successfully!");
        } else {
          const data: PricingCreate = {
            store_id: storeId,
            sku: sku,
            price: values.price,
            date: values.date,
          };
          await createPricing(data);
          showSuccess("Pricing created successfully!");
        }
        onSuccess();
        onHide();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to save pricing";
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
        <Modal.Title>{isEdit ? "Edit Pricing" : "Add Pricing"}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={formik.handleSubmit}>
        <Modal.Body>
          {formik.status && (
            <div className="alert alert-danger mb-3">{formik.status}</div>
          )}

          <Form.Group className="mb-3">
            <Form.Label>Store ID</Form.Label>
            <Form.Control type="text" value={storeId} disabled />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>SKU</Form.Label>
            <Form.Control type="text" value={sku} disabled />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>
              Price <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              min="0"
              name="price"
              value={formik.values.price}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              isInvalid={formik.touched.price && !!formik.errors.price}
              placeholder="0.00"
            />
            <Form.Control.Feedback type="invalid">
              {formik.errors.price}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>
              Date <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="date"
              name="date"
              value={formik.values.date}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              isInvalid={formik.touched.date && !!formik.errors.date}
              disabled={isEdit}
            />
            <Form.Control.Feedback type="invalid">
              {formik.errors.date}
            </Form.Control.Feedback>
            {isEdit && (
              <Form.Text className="text-muted">
                Date cannot be changed after creation.
              </Form.Text>
            )}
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
                Saving...
              </>
            ) : isEdit ? (
              "Update"
            ) : (
              "Create"
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
