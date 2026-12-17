
import { Link } from "react-router-dom";
import { Home, ArrowLeft } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        textAlign: "center",
      }}
    >
      <div
        className="card-box"
        style={{
          width: "100%",
          maxWidth: "480px",
          padding: "40px 24px",
        }}
      >
        <p
          style={{
            fontSize: "4rem",
            fontWeight: 800,
            lineHeight: 1,
            color: "#818cf8",
            marginBottom: "16px",
          }}
        >
          404
        </p>

        <h1 style={{ marginBottom: "12px" }}>Page Not Found</h1>

        <p
          style={{
            color: "var(--text-muted)",
            marginBottom: "24px",
            lineHeight: 1.6,
          }}
        >
          Sorry, the page you're looking for doesn't exist or may have
          been moved.
        </p>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <Link
            to="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
            }}
          >
            <Home size={16} />
            Back to Home
          </Link>

          <button
            type="button"
            onClick={() => window.history.back()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
            }}
          >
            <ArrowLeft size={16} />
            Go Back
          </button>
        </div>
      </div>
    </main>
  );
}
