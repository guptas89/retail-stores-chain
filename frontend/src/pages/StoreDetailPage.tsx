import { useEffect, useMemo, useReducer, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Spinner from "react-bootstrap/Spinner";
import Table from "react-bootstrap/Table";
import { getStore, type Store } from "../api/stores";
import { listProducts, type Product } from "../api/products";
import { StoreAddEdit } from "./stores/StoreAddEdit";
import { StoreDelete } from "./stores/StoreDelete";
import { PricingList } from "./pricing/PricingList";

function statusVariant(status: Store["status"]) {
  if (!status) return "secondary";
  return status === "Active" ? "success" : "secondary";
}

type StoreState = {
  store: Store | null;
  products: Product[];
  loading: boolean;
  error: string | null;
};

type StoreAction =
  | { type: "LOADING" }
  | { type: "SUCCESS"; store: Store; products: Product[] }
  | { type: "ERROR"; error: string };

function storeReducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case "LOADING":
      return { ...state, loading: true, error: null };
    case "SUCCESS":
      return {
        store: action.store,
        products: action.products,
        loading: false,
        error: null,
      };
    case "ERROR":
      return { ...state, loading: false, error: action.error };
    default:
      return state;
  }
}

export function StoreDetailPage() {
  const { storeId } = useParams<{ storeId: string }>();
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(storeReducer, {
    store: null,
    products: [],
    loading: true,
    error: null,
  });

  const [pricingState, setPricingState] = useState({
    open: false,
    sku: null as string | null,
  });
  const [modals, setModals] = useState({ edit: false, delete: false });

  const selectedProduct = useMemo(() => {
    if (!pricingState.sku) return null;
    return state.products.find((p) => p.sku === pricingState.sku) ?? null;
  }, [pricingState.sku, state.products]);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!storeId) return;
      dispatch({ type: "LOADING" });
      try {
        const [storeRes, productsRes] = await Promise.all([
          getStore(storeId),
          listProducts({ store_id: storeId, page: 1, page_size: 200 }),
        ]);
        if (cancelled) return;
        dispatch({
          type: "SUCCESS",
          store: storeRes,
          products: productsRes.items,
        });
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Failed to load store details";
        if (!cancelled) dispatch({ type: "ERROR", error: message });
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [storeId]);

  function openPricing(sku: string) {
    setPricingState({ open: true, sku });
  }

  function handleEditSuccess(updatedStore: Store) {
    dispatch({
      type: "SUCCESS",
      store: updatedStore,
      products: state.products,
    });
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

  if (state.error) {
    return (
      <Alert variant="danger">
        <div className="fw-semibold mb-1">Couldn't load store</div>
        <div className="small">{state.error}</div>
      </Alert>
    );
  }

  if (state.loading || !state.store) {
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
          <h1 className="h3 mb-1">{state.store.name ?? "Unnamed store"}</h1>
          <div className="text-muted">{state.store.store_id}</div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <Badge bg={statusVariant(state.store.status)}>
            {state.store.status ?? "Unknown"}
          </Badge>
          <Button
            variant="outline-primary"
            size="sm"
            onClick={() => setModals({ ...modals, edit: true })}
          >
            Edit
          </Button>
          <Button
            variant="outline-danger"
            size="sm"
            onClick={() => setModals({ ...modals, delete: true })}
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
              <div>{state.store.address ?? "—"}</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-muted small">Country</div>
              <div>{state.store.country}</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-muted small">Created by</div>
              <div>{state.store.created_by ?? "—"}</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-muted small">Updated by</div>
              <div>{state.store.updated_by ?? "—"}</div>
            </div>
          </div>
        </Card.Body>
      </Card>

      <div className="d-flex align-items-end justify-content-between gap-3 mb-2">
        <div>
          <h2 className="h5 mb-1">Products</h2>
          <div className="text-muted small">
            Click "Pricing" to view price history for this store.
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
              {state.products.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center text-muted py-4">
                    No products found.
                  </td>
                </tr>
              ) : (
                state.products.map((p) => (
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
        show={pricingState.open}
        onHide={() => setPricingState({ open: false, sku: null })}
        storeId={storeId || null}
        sku={pricingState.sku}
        product={selectedProduct}
      />

      <StoreAddEdit
        show={modals.edit}
        onHide={() => setModals({ ...modals, edit: false })}
        onSuccess={handleEditSuccess}
        store={state.store}
      />

      <StoreDelete
        show={modals.delete}
        onHide={() => setModals({ ...modals, delete: false })}
        onSuccess={handleDeleteSuccess}
        store={state.store}
      />
    </>
  );
}
