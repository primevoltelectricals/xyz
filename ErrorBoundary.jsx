import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Logged to the browser console so it's easy to diagnose from devtools.
    console.error("PrimeVolt site crashed:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#0B132B",
            color: "#fff",
            fontFamily: "Inter, system-ui, sans-serif",
            textAlign: "center",
            padding: "24px",
          }}
        >
          <h1 style={{ fontSize: "1.5rem", marginBottom: "12px" }}>Something went wrong</h1>
          <p style={{ color: "rgba(255,255,255,0.7)", marginBottom: "20px", maxWidth: 420 }}>
            The page hit an unexpected error. Reloading usually fixes it — if it keeps happening,
            check the browser console for details.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              background: "#D4AF37",
              color: "#0B132B",
              border: "none",
              borderRadius: "999px",
              padding: "10px 24px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
