
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Wait until Supabase finishes checking the session.
  if (loading) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
        aria-busy="true"
        aria-live="polite"
      >
        <p role="status" style={{ color: "var(--text-muted)" }}>
          Checking your session...
        </p>
      </main>
    );
  }

  // Remember the requested page before redirecting to login.
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  // Allow authenticated users to access the protected page.
  return children;
}
