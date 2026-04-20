import { useEffect, useState } from "react";
import Alert from "react-bootstrap/Alert";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import Spinner from "react-bootstrap/Spinner";
import Table from "react-bootstrap/Table";
import Pagination from "react-bootstrap/Pagination";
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

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;

  const [showPricingModal, setShowPricingModal] = useState(false);
  const [editingPricing, setEditingPricing] = useState<Pricing | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingPricing, setDeletingPricing] = useState<Pricing | null>(null);

  useEffect(() => {
    if (show && storeId && sku) {
      setPage(1); // Reset to page 1 when modal opens
      loadPricing(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, storeId, sku]);

  async function loadPricing(pageNum: number = page) {
    if (!storeId || !sku) return;
    setLoading(true);
    setError(null);
    try {
      const data = await listPricing({
        store_id: storeId,
        sku,
        page: pageNum,
        page_size: pageSize,
      });
      setPricingRows(data.items);
      setTotal(data.total);
      setTotalPages(data.pages);
      setPage(pageNum);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to load pricing";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  function handlePageChange(newPage: number) {
    loadPricing(newPage);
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
            <>
              <div className="mb-2 text-muted small">
                Showing {pricingRows.length} of {total} pricing records
              </div>
              <Table responsive bordered hover size="sm" className="mb-3">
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

              {totalPages > 1 && (
                <div className="d-flex justify-content-center">
                  <Pagination size="sm">
                    <Pagination.First
                      onClick={() => handlePageChange(1)}
                      disabled={page === 1}
                    />
                    <Pagination.Prev
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page === 1}
                    />

                    {/* Show page numbers */}
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (page <= 3) {
                        pageNum = i + 1;
                      } else if (page >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = page - 2 + i;
                      }

                      return (
                        <Pagination.Item
                          key={pageNum}
                          active={pageNum === page}
                          onClick={() => handlePageChange(pageNum)}
                        >
                          {pageNum}
                        </Pagination.Item>
                      );
                    })}

                    <Pagination.Next
                      onClick={() => handlePageChange(page + 1)}
                      disabled={page === totalPages}
                    />
                    <Pagination.Last
                      onClick={() => handlePageChange(totalPages)}
                      disabled={page === totalPages}
                    />
                  </Pagination>
                </div>
              )}
            </>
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
