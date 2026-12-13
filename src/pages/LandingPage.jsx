import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Share2, Layers, Eye } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div style={{ maxWidth: "820px", margin: "0 auto", padding: "32px 20px 60px" }}>
      {/* Top Navbar */}
      <nav
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "56px",
        }}
      >
        <strong style={{ fontSize: "1.15rem", letterSpacing: "-0.02em" }}>
          Proof<span style={{ color: "var(--accent)" }}>OfWork</span>
        </strong>

        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <Link to="/sample" style={{ fontSize: "0.92rem", color: "var(--text-muted)" }}>
            Sample Portfolio
          </Link>
          {user ? (
            <Link
              to="/dashboard"
              style={{
                padding: "0.5rem 1rem",
                backgroundColor: "var(--accent)",
                color: "#fff",
                borderRadius: "8px",
                fontWeight: 600,
                fontSize: "0.9rem",
                textDecoration: "none",
              }}
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" style={{ fontSize: "0.92rem" }}>
                Log In
              </Link>
              <Link
                to="/signup"
                style={{
                  padding: "0.5rem 1rem",
                  backgroundColor: "var(--accent)",
                  color: "#fff",
                  borderRadius: "8px",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  textDecoration: "none",
                }}
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <div style={{ textAlign: "center", marginBottom: "52px" }}>
        <span className="badge" style={{ marginBottom: "14px" }}>
          Show, Don&apos;t Just Tell
        </span>
        <h1 style={{ fontSize: "2.4rem", lineHeight: 1.2, marginBottom: "16px", letterSpacing: "-0.03em" }}>
          Turn your projects &amp; certificates into a verifiable portfolio
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", maxWidth: "600px", margin: "0 auto 28px" }}>
          Collect your shipped projects, hackathons, and certifications with live evidence links on one clean public URL you can share with recruiters.
        </p>

        <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
          <Link
            to={user ? "/dashboard" : "/signup"}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "0.75rem 1.4rem",
              backgroundColor: "var(--accent)",
              color: "#ffffff",
              borderRadius: "8px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            {user ? "Open Your Dashboard" : "Create Free Portfolio"} <ArrowRight size={17} />
          </Link>

          <Link
            to="/sample"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "0.75rem 1.4rem",
              backgroundColor: "#27272a",
              color: "#ffffff",
              borderRadius: "8px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <Eye size={17} /> View Sample Portfolio
          </Link>
        </div>
      </div>

      {/* 3 Feature Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "16px" }}>
        <div className="card-box" style={{ marginBottom: 0 }}>
          <ShieldCheck size={22} color="#818cf8" style={{ marginBottom: "10px" }} />
          <h3>Evidence-Backed</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Attach GitHub repos, live demos, or certificate URLs so every entry shows clear proof.
          </p>
        </div>

        <div className="card-box" style={{ marginBottom: 0 }}>
          <Layers size={22} color="#818cf8" style={{ marginBottom: "10px" }} />
          <h3>Structured Categories</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Organize Projects, Certifications, Hackathons, and Experience cleanly in one place.
          </p>
        </div>

        <div className="card-box" style={{ marginBottom: 0 }}>
          <Share2 size={22} color="#818cf8" style={{ marginBottom: "10px" }} />
          <h3>One-Click Share Link</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Get your personal <code>/u/username</code> page ready for resumes, LinkedIn, and job applications.
          </p>
        </div>
      </div>
    </div>
  );
}
