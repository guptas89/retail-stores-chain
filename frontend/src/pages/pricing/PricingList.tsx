import { useEffect, useState } from "react";
import Alert from "react-bootstrap/Alert";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import Spinner from "react-bootstrap/Spinner";
import Table from "react-bootstrap/Table";
import { listPricing, type Pricing } from "../../api/pricing";
import { type Product } from "../../api/products";
import { PricingAddEdit } from "./PricingAddEdit";
import { PricingDelete } from "./PricingDelete";

type PricingListProps = {
  show: boolean;
  onHide: () => void;
  storeId: string | null;
  sku: string | null;
  product: Product | null;
};

export function PricingList({
  show,
  onHide,
  storeId,
  sku,
  product,
}: PricingListProps) {
  const [pricingRows, setPricingRows] = useState<Pricing[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showPricingModal, setShowPricingModal] = useState(false);
  const [editingPricing, setEditingPricing] = useState<Pricing | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingPricing, setDeletingPricing] = useState<Pricing | null>(null);

  useEffect(() => {
    if (show && storeId && sku) {
      loadPricing();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, storeId, sku]);

  async function loadPricing() {
    if (!storeId || !sku) return;
    setLoading(true);
    setError(null);
    try {
      const data = await listPricing({
        store_id: storeId,
        sku,
        page_size: 200,
      });
      setPricingRows(data.items);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to load pricing";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  function handleAddPricing() {
    setEditingPricing(null);
    setShowPricingModal(true);
  }

  function handleEditPricing(pricing: Pricing) {
    setEditingPricing(pricing);
    setShowPricingModal(true);
  }

  function handleDeleteClick(pricing: Pricing) {
    setDeletingPricing(pricing);
    setShowDeleteModal(true);
  }

  async function handleDeleteSuccess() {
    // Reload pricing data
    await loadPricing();
  }

  async function handlePricingSuccess() {
    // Reload pricing data
    await loadPricing();
  }

  return (
    <>
      <Modal show={show} onHide={onHide} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>
            Pricing
            {product?.product_name ? ` — ${product.product_name}` : ""}{" "}
            {sku ? <span className="text-muted">({sku})</span> : null}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error ? (
            <Alert variant="danger" className="mb-0">
              <div className="fw-semibold mb-1">Couldn't load pricing</div>
              <div className="small">{error}</div>
            </Alert>
          ) : loading ? (
            <div className="d-flex align-items-center gap-2 text-muted">
              <Spinner size="sm" />
              Loading pricing…
            </div>
          ) : pricingRows.length === 0 ? (
            <Alert variant="secondary" className="mb-0">
              No pricing found for this product in this store.
            </Alert>
          ) : (
            <Table responsive bordered hover size="sm" className="mb-0">
              <thead className="table-light">
                <tr>
                  <th>Date</th>
                  <th className="text-end">Price</th>
                  <th>Import</th>
                  <th style={{ width: "140px" }} className="text-end">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {pricingRows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td className="text-end">${r.price}</td>
                    <td className="text-muted">{r.import_id ?? "Manual"}</td>
                    <td className="text-end">
                      <Button
                        variant="outline-primary"
                        size="sm"
                        className="me-1"
                        onClick={() => handleEditPricing(r)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={() => handleDeleteClick(r)}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="primary"
            onClick={handleAddPricing}
            disabled={!sku || !storeId}
          >
            Add Pricing
          </Button>
          <Button variant="secondary" onClick={onHide}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      <PricingAddEdit
        show={showPricingModal}
        onHide={() => setShowPricingModal(false)}
        onSuccess={handlePricingSuccess}
        storeId={storeId || ""}
        sku={sku || ""}
        pricing={editingPricing}
      />

      <PricingDelete
        show={showDeleteModal}
        onHide={() => setShowDeleteModal(false)}
        onSuccess={handleDeleteSuccess}
        pricing={deletingPricing}
      />
    </>
  );
}
