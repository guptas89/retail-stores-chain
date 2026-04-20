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
import { ProductAddEdit } from "../products/ProductAddEdit";
import { ProductDelete } from "../products/ProductDelete";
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

  const [productModals, setProductModals] = useState({
    add: false,
    edit: false,
    delete: false,
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const selectedProductForPricing = useMemo(() => {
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

  async function reloadProducts() {
    if (!storeId) return;
    try {
      const productsRes = await listProducts({
        store_id: storeId,
        page: 1,
        page_size: 200,
      });
      setProducts(productsRes.items);
    } catch (err) {
      console.error("Failed to reload products:", err);
    }
  }

  function handleProductSuccess() {
    reloadProducts();
  }

  function handleProductDeleteSuccess() {
    reloadProducts();
  }

  function openEditProduct(product: Product) {
    setSelectedProduct(product);
    setProductModals({ ...productModals, edit: true });
  }

  function openDeleteProduct(product: Product) {
    setSelectedProduct(product);
    setProductModals({ ...productModals, delete: true });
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
              <div className="text-muted small">Country</div>
              <div>{store.country}</div>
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
        </div>{" "}
        <Button
          variant="primary"
          size="sm"
          onClick={() => setProductModals({ ...productModals, add: true })}
        >
          Add Product
        </Button>{" "}
      </div>

      <Card className="shadow-sm">
        <Card.Body className="p-0">
          <Table responsive hover className="mb-0 align-middle">
            <thead className="table-light">
              <tr>
                <th style={{ width: "30%" }}>Product</th>
                <th>SKU</th>
                <th style={{ width: 240 }} className="text-end">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center text-muted py-5">
                    <div className="mb-2">
                      No products found for this store.
                    </div>
                    <div className="small">
                      Click the "Add Product" button above to create your first
                      product.
                    </div>
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.product_name ?? "Unnamed product"}</td>
                    <td className="text-muted">{p.sku}</td>
                    <td className="text-end">
                      <div className="d-flex gap-1 justify-content-end">
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          onClick={() => openPricing(p.sku)}
                        >
                          Pricing
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-primary"
                          onClick={() => openEditProduct(p)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-danger"
                          onClick={() => openDeleteProduct(p)}
                        >
                          Delete
                        </Button>
                      </div>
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
        product={selectedProductForPricing}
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

      <ProductAddEdit
        show={productModals.add}
        onHide={() => setProductModals({ ...productModals, add: false })}
        onSuccess={handleProductSuccess}
        defaultStoreId={storeId}
      />

      <ProductAddEdit
        show={productModals.edit}
        onHide={() => {
          setProductModals({ ...productModals, edit: false });
          setSelectedProduct(null);
        }}
        onSuccess={handleProductSuccess}
        product={selectedProduct}
        defaultStoreId={storeId}
      />

      <ProductDelete
        show={productModals.delete}
        onHide={() => {
          setProductModals({ ...productModals, delete: false });
          setSelectedProduct(null);
        }}
        onSuccess={handleProductDeleteSuccess}
        product={selectedProduct}
      />
    </>
  );
}
