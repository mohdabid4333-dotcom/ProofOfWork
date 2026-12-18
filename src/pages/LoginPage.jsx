
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const { error: signInError } = await signIn({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      // Return to the originally requested protected page.
      const requestedLocation = location.state?.from;

      const isSafePath =
        typeof requestedLocation?.pathname === "string" &&
        requestedLocation.pathname.startsWith("/") &&
        !requestedLocation.pathname.startsWith("//");

      const destination = isSafePath
        ? {
            pathname: requestedLocation.pathname,
            search: requestedLocation.search || "",
            hash: requestedLocation.hash || "",
          }
        : "/dashboard";

      navigate(destination, { replace: true });
    } catch (err) {
      console.error("Login error:", err);
      setError("Something went wrong while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "420px", margin: "70px auto", padding: "0 20px" }}>
      <div className="card-box">
        <span className="badge" style={{ marginBottom: "10px" }}>
          ProofOfWork
        </span>

        <h2>Welcome Back</h2>

        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "0.9rem",
            marginBottom: "18px",
          }}
        >
          Sign in to manage your proof-of-work portfolio
        </p>

        {error && (
          <div
            role="alert"
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              marginBottom: "14px",
              backgroundColor: "rgba(239,68,68,0.15)",
              color: "#f87171",
              border: "1px solid currentColor",
              fontSize: "0.88rem",
            }}
          >
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            disabled={loading}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            disabled={loading}
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: "4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            <LogIn size={16} />
            {loading ? "Signing in..." : "Log In"}
          </button>
        </form>

        <p
          style={{
            marginTop: "18px",
            fontSize: "0.9rem",
            color: "var(--text-muted)",
            textAlign: "center",
          }}
        >
          Don&apos;t have an account? <Link to="/signup">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
