import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (message, variant = "success") => {
      const id = ++idRef.current;
      setToasts((current) => [...current, { id, message, variant }]);
      setTimeout(() => dismiss(id), 3500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div style={containerStyle}>
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            style={{
              ...toastStyle,
              borderColor: toast.variant === "error" ? "var(--color-danger)" : "var(--color-border)"
            }}
          >
            <span
              style={{
                ...dotStyle,
                background: toast.variant === "error" ? "var(--color-danger)" : "var(--color-success)"
              }}
            />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}

const containerStyle = {
  position: "fixed",
  bottom: "20px",
  right: "20px",
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  zIndex: 1000
};

const toastStyle = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  background: "var(--color-bg)",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius-md)",
  boxShadow: "var(--shadow-md)",
  padding: "10px 14px",
  fontSize: "13px",
  color: "var(--color-text)",
  minWidth: "220px"
};

const dotStyle = {
  width: "6px",
  height: "6px",
  borderRadius: "50%",
  flexShrink: 0
};