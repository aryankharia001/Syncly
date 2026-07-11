import { Link } from "react-router-dom";

function Header({ children }) {
  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "14px 32px",
        borderBottom: "1px solid var(--color-border)"
      }}
    >
      <Link to="/" style={{ textDecoration: "none", display: "flex", alignItems: "baseline", gap: "8px" }}>
        <span style={{ fontSize: "15px", fontWeight: 600, color: "var(--color-text)" }}>Syncly</span>
        <span style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>Collaborative Editor</span>
      </Link>
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>{children}</div>
    </header>
  );
}

export default Header;