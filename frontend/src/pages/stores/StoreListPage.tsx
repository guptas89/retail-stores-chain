import { useEffect, useMemo, useState } from "react";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Col from "react-bootstrap/Col";
import Row from "react-bootstrap/Row";
import Spinner from "react-bootstrap/Spinner";
import { Link } from "react-router-dom";
import { listStores, type Store } from "../../api/stores";
import { StoreAddEdit } from "./StoreAddEdit";
import { StoreDelete } from "./StoreDelete";

function statusVariant(status: Store["status"]) {
  if (!status) return "secondary";
  return status === "Active" ? "success" : "secondary";
}

export function StoreListPage() {
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingStore, setEditingStore] = useState<Store | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingStore, setDeletingStore] = useState<Store | null>(null);

  useEffect(() => {
    loadStores();
  }, []);

  async function loadStores() {
    setLoading(true);
    setError(null);
    try {
      const data = await listStores({ page: 1, page_size: 50 });
      setStores(data.items);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to load stores";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  function handleAddClick() {
    setEditingStore(null);
    setShowFormModal(true);
  }

  function handleEditClick(store: Store) {
    setEditingStore(store);
    setShowFormModal(true);
  }

  function handleFormSuccess(store: Store) {
    // Update or add the store in the list
    setStores((prev) => {
      const index = prev.findIndex((s) => s.store_id === store.store_id);
      if (index >= 0) {
        const updated = [...prev];
        updated[index] = store;
        return updated;
      }
      return [store, ...prev];
    });
  }

  function handleDeleteClick(store: Store) {
    setDeletingStore(store);
    setShowDeleteModal(true);
  }

  function handleDeleteSuccess() {
    if (!deletingStore) return;
    setStores((prev) =>
      prev.filter((s) => s.store_id !== deletingStore.store_id),
    );
  }

  const storeCount = useMemo(() => stores.length, [stores.length]);

  return (
    <>
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Stores</h1>
          <div className="text-muted">
            Browse all stores in the chain{!loading ? ` (${storeCount})` : ""}
          </div>
        </div>
        <Button variant="primary" onClick={handleAddClick}>
          Add store
        </Button>
      </div>

      {error ? (
        <Alert variant="danger">
          <div className="fw-semibold mb-1">Couldn't load stores</div>
          <div className="small">{error}</div>
          <div className="small mt-2">
            Make sure the backend is running on <code>127.0.0.1:8000</code>.
          </div>
        </Alert>
      ) : loading ? (
        <div className="d-flex align-items-center gap-2 text-muted">
          <Spinner size="sm" />
          Loading stores…
        </div>
      ) : stores.length === 0 ? (
        <Alert variant="secondary" className="mb-0">
          No stores found.
        </Alert>
      ) : (
        <Row xs={1} md={2} lg={3} className="g-3">
          {stores.map((store) => (
            <Col key={store.id}>
              <Card className="h-100 shadow-sm">
                <Card.Body className="d-flex flex-column">
                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <div>
                      <Card.Title className="mb-1">
                        {store.name ?? "Unnamed store"}
                      </Card.Title>
                      <div className="text-muted small">{store.store_id}</div>
                    </div>
                    <Badge bg={statusVariant(store.status)}>
                      {store.status ?? "Unknown"}
                    </Badge>
                  </div>

                  {store.address ? (
                    <div className="mt-3 small">
                      <div className="text-muted">Address</div>
                      <div>{store.address}</div>
                    </div>
                  ) : null}

                  <div className="mt-2 small">
                    <div className="text-muted">Country</div>
                    <div>{store.country}</div>
                  </div>

                  <div className="mt-auto pt-3 d-flex gap-2">
                    <Link
                      to={`/stores/${encodeURIComponent(store.store_id)}`}
                      className="btn btn-outline-primary btn-sm"
                    >
                      View
                    </Link>
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => handleEditClick(store)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => handleDeleteClick(store)}
                    >
                      Delete
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <StoreAddEdit
        show={showFormModal}
        onHide={() => setShowFormModal(false)}
        onSuccess={handleFormSuccess}
        store={editingStore}
      />

      <StoreDelete
        show={showDeleteModal}
        onHide={() => setShowDeleteModal(false)}
        onSuccess={handleDeleteSuccess}
        store={deletingStore}
      />
    </>
  );
}
