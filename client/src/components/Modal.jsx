import { useEffect } from "react";

function Modal({ title, children, onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <h2 style={{ fontSize: "14px", fontWeight: 600, margin: "0 0 14px" }}>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export default Modal;