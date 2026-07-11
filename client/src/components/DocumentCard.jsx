import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "./Button.jsx";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function DocumentCard({ doc, onRename, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(doc.name);

  const submitRename = async () => {
    setIsEditing(false);
    if (name.trim() && name.trim() !== doc.name) {
      await onRename(name.trim());
    } else {
      setName(doc.name);
    }
  };

  return (
    <div
      className="card"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "14px 16px"
      }}
    >
      <div style={{ minWidth: 0, flex: 1 }}>
        {isEditing ? (
          <input
            autoFocus
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={submitRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitRename();
              if (e.key === "Escape") {
                setName(doc.name);
                setIsEditing(false);
              }
            }}
            style={{ maxWidth: "280px" }}
          />
        ) : (
          <Link
            to={`/documents/${doc.documentId}`}
            style={{
              fontSize: "14px",
              fontWeight: 500,
              color: "var(--color-text)",
              textDecoration: "none",
              display: "block",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
          >
            {doc.name}
          </Link>
        )}
        <div style={{ fontSize: "12px", color: "var(--color-text-muted)", marginTop: "2px" }}>
          Edited {formatDate(doc.updatedAt)}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}>
        <Button variant="ghost" onClick={() => setIsEditing(true)}>
          Rename
        </Button>
        <Button variant="ghost" onClick={onDelete}>
          Delete
        </Button>
        <Link to={`/documents/${doc.documentId}`}>
          <Button variant="secondary">Open</Button>
        </Link>
      </div>
    </div>
  );
}

export default DocumentCard;