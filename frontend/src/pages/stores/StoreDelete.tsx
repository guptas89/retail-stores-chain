import { useState } from "react";
import { deleteStore, type Store } from "../../api/stores";
import { useToast } from "../../contexts/ToastContext";
import { ConfirmationModal } from "../../components/ConfirmationModal";

type StoreDeleteProps = {
  show: boolean;
  onHide: () => void;
  onSuccess: () => void;
  store: Store | null;
};

export function StoreDelete({
  show,
  onHide,
  onSuccess,
  store,
}: StoreDeleteProps) {
  const { showSuccess, showError } = useToast();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!store) return;
    setDeleting(true);
    try {
      await deleteStore(store.store_id);
      onSuccess();
      onHide();
      showSuccess(
        `Store "${store.name || store.store_id}" deleted successfully!`,
      );
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to delete store";
      showError(message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <ConfirmationModal
      show={show}
      onHide={onHide}
      onConfirm={handleDelete}
      title="Delete Store"
      message={
        <>
          Are you sure you want to delete{" "}
          <strong>{store?.name ?? store?.store_id}</strong>? This action cannot
          be undone.
        </>
      }
      confirmText="Delete"
      confirmVariant="danger"
      isLoading={deleting}
      loadingText="Deleting..."
    />
  );
}
