import { useState } from "react";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import { deleteProduct, type Product } from "../../api/products";
import { useToast } from "../../contexts/ToastContext";

type ProductDeleteProps = {
  show: boolean;
  onHide: () => void;
  onSuccess: () => void;
  product: Product | null;
};

export function ProductDelete({
  show,
  onHide,
  onSuccess,
  product,
}: ProductDeleteProps) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!product) return;
    setError(null);
    setLoading(true);
    try {
      await deleteProduct(product.sku);
      showToast("Product deleted successfully", "success");
      onSuccess();
      onHide();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to delete product";
      setError(message);
      showToast(message, "danger");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Delete Product</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        <p className="mb-0">
          Are you sure you want to delete the product{" "}
          <strong>{product?.product_name || product?.sku}</strong>?
        </p>
        <p className="text-muted small mb-0 mt-2">
          This action cannot be undone. All associated pricing data will also be
          deleted.
        </p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide} disabled={loading}>
          Cancel
        </Button>
        <Button variant="danger" onClick={handleDelete} disabled={loading}>
          {loading ? (
            <>
              <Spinner size="sm" className="me-2" />
              Deleting...
            </>
          ) : (
            "Delete"
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
