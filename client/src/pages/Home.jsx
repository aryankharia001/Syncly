import { useState } from "react";
import Header from "../components/Header.jsx";
import Button from "../components/Button.jsx";
import DocumentCard from "../components/DocumentCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import NewDocumentModal from "../components/NewDocumentModal.jsx";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import { useDocuments } from "../hooks/useDocuments.js";
import { useToast } from "../context/ToastContext.jsx";
import { useNavigate } from "react-router-dom";

function Home() {
  const { documents, loading, error, create, rename, remove } = useDocuments();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleCreate = async (name) => {
    try {
      const doc = await create(name);
      setShowCreateModal(false);
      showToast("Document created");
      navigate(`/documents/${doc.documentId}`);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleRename = async (documentId, name) => {
    try {
      await rename(documentId, name);
      showToast("Document renamed");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDelete = async () => {
    try {
      await remove(deleteTarget.documentId);
      setDeleteTarget(null);
      showToast("Document deleted");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div>
      <Header>
        <Button variant="primary" onClick={() => setShowCreateModal(true)}>
          New document
        </Button>
      </Header>

      <main style={{ maxWidth: "720px", margin: "0 auto", padding: "40px 24px" }}>
        <div style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "20px", fontWeight: 600, margin: "0 0 4px" }}>Documents</h1>
          <p style={{ fontSize: "13px", color: "var(--color-text-secondary)", margin: 0 }}>
            Open a document to edit it together with anyone who has the link.
          </p>
        </div>

        {loading && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton" style={{ height: "56px" }} />
            ))}
          </div>
        )}

        {!loading && error && (
          <div
            style={{
              border: "1px solid var(--color-danger)",
              background: "var(--color-danger-subtle)",
              color: "var(--color-danger)",
              borderRadius: "var(--radius-md)",
              padding: "12px 16px",
              fontSize: "13px"
            }}
          >
            Couldn't load documents: {error}
          </div>
        )}

        {!loading && !error && documents.length === 0 && (
          <EmptyState onCreate={() => setShowCreateModal(true)} />
        )}

        {!loading && !error && documents.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {documents.map((doc) => (
              <DocumentCard
                key={doc.documentId}
                doc={doc}
                onRename={(name) => handleRename(doc.documentId, name)}
                onDelete={() => setDeleteTarget(doc)}
              />
            ))}
          </div>
        )}
      </main>

      {showCreateModal && (
        <NewDocumentModal onCreate={handleCreate} onClose={() => setShowCreateModal(false)} />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          documentName={deleteTarget.name}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

export default Home;