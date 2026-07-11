function EmptyState({ onCreate }) {
  return (
    <div
      style={{
        border: "1px dashed var(--color-border-strong)",
        borderRadius: "var(--radius-md)",
        padding: "48px 24px",
        textAlign: "center"
      }}
    >
      <p style={{ fontSize: "14px", color: "var(--color-text)", margin: "0 0 4px", fontWeight: 500 }}>
        No documents yet
      </p>
      <p style={{ fontSize: "13px", color: "var(--color-text-secondary)", margin: "0 0 16px" }}>
        Create a document to start writing with others in real time.
      </p>
      <button className="btn btn-primary" onClick={onCreate}>
        New document
      </button>
    </div>
  );
}

export default EmptyState;