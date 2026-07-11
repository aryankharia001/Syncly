import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCollaborativeDoc } from "../hooks/useCollaborativeDoc.js";
import ConnectionStatus from "../components/ConnectionStatus.jsx";
import { fetchDocument } from "../services/api.js";

function Editor() {
  const { documentId } = useParams();
  const { text, isConnected, textRef, handleKeyDown } = useCollaborativeDoc(documentId);
  const [docName, setDocName] = useState(null);
  const [nameError, setNameError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchDocument(documentId)
      .then((doc) => {
        if (!cancelled) setDocName(doc.name);
      })
      .catch(() => {
        if (!cancelled) setNameError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 24px",
          borderBottom: "1px solid var(--color-border)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: 0 }}>
          <Link
            to="/"
            style={{ fontSize: "13px", color: "var(--color-text-secondary)", textDecoration: "none" }}
          >
            ← Back
          </Link>
          <span
            style={{
              fontSize: "14px",
              fontWeight: 500,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
          >
            {nameError ? "Untitled Document" : docName ?? "Loading…"}
          </span>
        </div>
        <ConnectionStatus isConnected={isConnected} />
      </header>

      <main style={{ flex: 1, padding: "24px", display: "flex", justifyContent: "center", overflow: "auto" }}>
        <textarea
          ref={textRef}
          value={text}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          placeholder="Start typing…"
          style={{
            width: "100%",
            maxWidth: "760px",
            height: "100%",
            resize: "none",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-md)",
            padding: "24px",
            fontSize: "14px",
            lineHeight: 1.6,
            fontFamily: "var(--font-mono)",
            color: "var(--color-text)",
            background: "var(--color-bg)"
          }}
        />
      </main>
    </div>
  );
}

export default Editor;