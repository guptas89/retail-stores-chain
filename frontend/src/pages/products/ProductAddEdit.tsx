import { useEffect } from "react";
import { useFormik } from "formik";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import Alert from "react-bootstrap/Alert";
import {
  createProduct,
  updateProduct,
  type Product,
  type ProductCreate,
  type ProductUpdate,
} from "../../api/products";
import { useToast } from "../../contexts/ToastContext";
import { Button } from "../../components";

type ProductAddEditProps = {
  show: boolean;
  onHide: () => void;
  onSuccess: (product: Product) => void;
  product?: Product | null;
  defaultStoreId?: string | null;
};

interface FormValues {
  sku: string;
  product_name: string;
  store_id: string;
}

export function ProductAddEdit({
  show,
  onHide,
  onSuccess,
  product,
  defaultStoreId,
}: ProductAddEditProps) {
  const { showToast } = useToast();
  const isEdit = !!product;

  const formik = useFormik<FormValues>({
    initialValues: {
      sku: product?.sku || "",
      product_name: product?.product_name || "",
      store_id: product?.store_id || defaultStoreId || "",
    },
    enableReinitialize: true,
    validate: (values) => {
      const errors: Partial<Record<keyof FormValues, string>> = {};
      if (!values.sku.trim()) {
        errors.sku = "SKU is required";
      } else if (values.sku.length > 50) {
        errors.sku = "SKU must be 50 characters or less";
      }
      if (values.product_name && values.product_name.length > 255) {
        errors.product_name = "Product name must be 255 characters or less";
      }
      if (values.store_id && values.store_id.length > 50) {
        errors.store_id = "Store ID must be 50 characters or less";
      }
      return errors;
    },
    onSubmit: async (values, { setSubmitting, setStatus }) => {
      setStatus({ error: null });
      try {
        let result: Product;
        if (isEdit && product) {
          const payload: ProductUpdate = {
            product_name: values.product_name.trim() || null,
            store_id: values.store_id.trim() || null,
          };
          result = await updateProduct(product.sku, payload);
          showToast("Product updated successfully", "success");
        } else {
          const payload: ProductCreate = {
            sku: values.sku.trim(),
            product_name: values.product_name.trim() || null,
            store_id: values.store_id.trim() || null,
          };
          result = await createProduct(payload);
          showToast("Product created successfully", "success");
        }
        onSuccess(result);
        onHide();
        formik.resetForm();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to save product";
        setStatus({ error: message });
        showToast(message, "danger");
      } finally {
        setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    if (!show) {
      formik.resetForm();
      formik.setStatus({ error: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  return (
    <Modal show={show} onHide={onHide} centered>
      <form onSubmit={formik.handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{isEdit ? "Edit Product" : "Add Product"}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {formik.status?.error && (
            <Alert variant="danger" className="mb-3">
              {formik.status.error}
            </Alert>
          )}

          <Form.Group className="mb-3">
            <Form.Label>
              SKU <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="text"
              name="sku"
              placeholder="Enter SKU"
              value={formik.values.sku}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              isInvalid={formik.touched.sku && !!formik.errors.sku}
              disabled={isEdit}
            />
            <Form.Control.Feedback type="invalid">
              {formik.errors.sku}
            </Form.Control.Feedback>
            {isEdit && (
              <Form.Text className="text-muted">
                SKU cannot be changed after creation
              </Form.Text>
            )}
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Product Name</Form.Label>
            <Form.Control
              type="text"
              name="product_name"
              placeholder="Enter product name"
              value={formik.values.product_name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              isInvalid={
                formik.touched.product_name && !!formik.errors.product_name
              }
            />
            <Form.Control.Feedback type="invalid">
              {formik.errors.product_name}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Store ID</Form.Label>
            <Form.Control
              type="text"
              name="store_id"
              placeholder="Enter store ID (optional)"
              value={formik.values.store_id}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              isInvalid={formik.touched.store_id && !!formik.errors.store_id}
            />
            <Form.Control.Feedback type="invalid">
              {formik.errors.store_id}
            </Form.Control.Feedback>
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
            loading={formik.isSubmitting}
            loadingText="Saving..."
          >
            {isEdit ? "Update" : "Create"}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
