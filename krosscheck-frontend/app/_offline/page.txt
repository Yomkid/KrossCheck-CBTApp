export default function OfflinePage() {
  return (
    <main
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#f9fafb",
        color: "#333",
        textAlign: "center",
        padding: "1rem",
      }}
    >
      <h1>🔌 You're Offline</h1>
      <p>It seems your connection was lost. Please reconnect to continue using KrossCheck CBT App.</p>
      <button
        style={{
          marginTop: "1rem",
          padding: "0.6rem 1.2rem",
          borderRadius: "8px",
          background: "#2563eb",
          color: "white",
          border: "none",
          cursor: "pointer",
        }}
        onClick={() => location.reload()}
      >
        Try Again
      </button>
    </main>
  );
}
