function ConnectionStatus({ isConnected }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "6px",
        fontSize: "12px",
        color: "var(--color-text-secondary)"
      }}
    >
      <span
        style={{
          width: "6px",
          height: "6px",
          borderRadius: "50%",
          background: isConnected ? "var(--color-success)" : "var(--color-text-muted)"
        }}
      />
      {isConnected ? "Connected" : "Reconnecting…"}
    </div>
  );
}

export default ConnectionStatus;