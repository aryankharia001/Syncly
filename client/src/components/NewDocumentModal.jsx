import { useState } from "react";
import Modal from "./Modal.jsx";
import Button from "./Button.jsx";

function NewDocumentModal({ onCreate, onClose }) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreate(name);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="New document" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <input
          autoFocus
          className="input"
          placeholder="Document name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Creating…" : "Create"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default NewDocumentModal;