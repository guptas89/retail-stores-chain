import { useState } from "react";
import { deletePricing, type Pricing } from "../../api/pricing";
import { useToast } from "../../contexts/ToastContext";
import { ConfirmationModal } from "../../components/ConfirmationModal";

type PricingDeleteProps = {
  show: boolean;
  onHide: () => void;
  onSuccess: () => void;
  pricing: Pricing | null;
};

export function PricingDelete({
  show,
  onHide,
  onSuccess,
  pricing,
}: PricingDeleteProps) {
  const { showSuccess, showError } = useToast();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!pricing) return;
    setDeleting(true);
    try {
      await deletePricing(pricing.id);
      onSuccess();
      onHide();
      showSuccess("Pricing deleted successfully!");
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Failed to delete pricing";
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
      title="Delete Pricing"
      message="Are you sure you want to delete this pricing record? This action cannot be undone."
      confirmText="Delete"
      confirmVariant="danger"
      isLoading={deleting}
      loadingText="Deleting..."
    />
  );
}
