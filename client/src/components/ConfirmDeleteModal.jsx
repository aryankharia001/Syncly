import { useState } from "react";
import Modal from "./Modal.jsx";
import Button from "./Button.jsx";

function ConfirmDeleteModal({ documentName, onConfirm, onClose }) {
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onConfirm();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Delete document" onClose={onClose}>
      <p style={{ fontSize: "13px", color: "var(--color-text-secondary)", margin: "0 0 16px" }}>
        This will permanently delete <strong style={{ color: "var(--color-text)" }}>{documentName}</strong>.
        This cannot be undone.
      </p>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" onClick={handleConfirm} disabled={submitting}>
          {submitting ? "Deleting…" : "Delete"}
        </Button>
      </div>
    </Modal>
  );
}

export default ConfirmDeleteModal;