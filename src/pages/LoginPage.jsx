import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } = await signIn({ email, password });

    if (error) {
      setError(error.message);
    } else {
      navigate("/dashboard");
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: "420px", margin: "70px auto", padding: "0 20px" }}>
      <div className="card-box">
        <span className="badge" style={{ marginBottom: "10px" }}>ProofOfWork</span>
        <h2>Welcome Back</h2>
        <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "18px" }}>
          Sign in to manage your proof-of-work portfolio
        </p>

        {error && (
          <div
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

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="submit"
            disabled={loading}
            style={{ marginTop: "4px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
          >
            <LogIn size={16} />
            {loading ? "Signing in..." : "Log In"}
          </button>
        </form>

        <p style={{ marginTop: "18px", fontSize: "0.9rem", color: "var(--text-muted)", textAlign: "center" }}>
          Don&apos;t have an account? <Link to="/signup">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
