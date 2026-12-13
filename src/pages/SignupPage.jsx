import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const { data, error } = await signUp({ fullName, email, password });

    if (error) {
      setError(error.message);
    } else if (!data.session) {
      setMessage("Please check your email to confirm signup.");
    } else {
      navigate("/dashboard");
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: "420px", margin: "70px auto", padding: "0 20px" }}>
      <div className="card-box">
        <span className="badge" style={{ marginBottom: "10px" }}>ProofOfWork</span>
        <h2>Create Account</h2>
        <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "18px" }}>
          Start building your public proof-of-work profile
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

        {message && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              marginBottom: "14px",
              backgroundColor: "rgba(16,185,129,0.15)",
              color: "#34d399",
              border: "1px solid currentColor",
              fontSize: "0.88rem",
            }}
          >
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <input
            type="text"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="submit"
            disabled={loading}
            style={{ marginTop: "4px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
          >
            <UserPlus size={16} />
            {loading ? "Creating account..." : "Sign Up"}
          </button>
        </form>

        <p style={{ marginTop: "18px", fontSize: "0.9rem", color: "var(--text-muted)", textAlign: "center" }}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
