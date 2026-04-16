import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Spinner from "react-bootstrap/Spinner";
import Table from "react-bootstrap/Table";
import { getStore, type Store } from "../../api/stores";
import { listProducts, type Product } from "../../api/products";
import { StoreAddEdit } from "./StoreAddEdit";
import { StoreDelete } from "./StoreDelete";
import { PricingList } from "../pricing/PricingList";

function statusVariant(status: Store["status"]) {
  if (!status) return "secondary";
  return status === "Active" ? "success" : "secondary";
}

export function StoreDetailPage() {
  const { storeId } = useParams<{ storeId: string }>();
  const navigate = useNavigate();

  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pricingOpen, setPricingOpen] = useState(false);
  const [pricingSku, setPricingSku] = useState<string | null>(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const selectedProduct = useMemo(() => {
    if (!pricingSku) return null;
    return products.find((p) => p.sku === pricingSku) ?? null;
  }, [pricingSku, products]);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!storeId) return;
      setLoading(true);
      setError(null);
      try {
        const [storeRes, productsRes] = await Promise.all([
          getStore(storeId),
          listProducts({ store_id: storeId, page: 1, page_size: 200 }),
        ]);
        if (cancelled) return;
        setStore(storeRes);
        setProducts(productsRes.items);
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Failed to load store details";
        if (!cancelled) setError(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [storeId]);

  async function openPricing(sku: string) {
    setPricingSku(sku);
    setPricingOpen(true);
  }

  function handleEditSuccess(updatedStore: Store) {
    setStore(updatedStore);
  }

  function handleDeleteSuccess() {
    navigate("/");
  }

  if (!storeId) {
    return (
      <Alert variant="danger" className="mb-0">
        Missing store id in URL.
      </Alert>
    );
  }

  if (error) {
    return (
      <Alert variant="danger">
        <div className="fw-semibold mb-1">Couldn’t load store</div>
        <div className="small">{error}</div>
      </Alert>
    );
  }

  if (loading || !store) {
    return (
      <div className="d-flex align-items-center gap-2 text-muted">
        <Spinner size="sm" />
        Loading store…
      </div>
    );
  }

  return (
    <>
      <div className="d-flex flex-column flex-md-row align-items-md-start justify-content-between gap-3 mb-3">
        <div>
          <h1 className="h3 mb-1">{store.name ?? "Unnamed store"}</h1>
          <div className="text-muted">{store.store_id}</div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <Badge bg={statusVariant(store.status)}>
            {store.status ?? "Unknown"}
          </Badge>
          <Button
            variant="outline-primary"
            size="sm"
            onClick={() => setShowEditModal(true)}
          >
            Edit
          </Button>
          <Button
            variant="outline-danger"
            size="sm"
            onClick={() => setShowDeleteModal(true)}
          >
            Delete
          </Button>
        </div>
      </div>

      <Card className="shadow-sm mb-4">
        <Card.Body>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <div className="text-muted small">Address</div>
              <div>{store.address ?? "—"}</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-muted small">Created by</div>
              <div>{store.created_by ?? "—"}</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-muted small">Updated by</div>
              <div>{store.updated_by ?? "—"}</div>
            </div>
          </div>
        </Card.Body>
      </Card>

      <div className="d-flex align-items-end justify-content-between gap-3 mb-2">
        <div>
          <h2 className="h5 mb-1">Products</h2>
          <div className="text-muted small">
            Click “Pricing” to view price history for this store.
          </div>
        </div>
      </div>

      <Card className="shadow-sm">
        <Card.Body className="p-0">
          <Table responsive hover className="mb-0 align-middle">
            <thead className="table-light">
              <tr>
                <th style={{ width: "32%" }}>Product</th>
                <th>SKU</th>
                <th style={{ width: 140 }} className="text-end">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center text-muted py-4">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.product_name ?? "Unnamed product"}</td>
                    <td className="text-muted">{p.sku}</td>
                    <td className="text-end">
                      <Button
                        size="sm"
                        variant="outline-secondary"
                        onClick={() => openPricing(p.sku)}
                      >
                        Pricing
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      <PricingList
        show={pricingOpen}
        onHide={() => setPricingOpen(false)}
        storeId={storeId || null}
        sku={pricingSku}
        product={selectedProduct}
      />

      <StoreAddEdit
        show={showEditModal}
        onHide={() => setShowEditModal(false)}
        onSuccess={handleEditSuccess}
        store={store}
      />

      <StoreDelete
        show={showDeleteModal}
        onHide={() => setShowDeleteModal(false)}
        onSuccess={handleDeleteSuccess}
        store={store}
      />
    </>
  );
}
