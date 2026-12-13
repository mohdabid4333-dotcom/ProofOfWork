import { Link } from "react-router-dom";
import { ArrowLeft, Award, ExternalLink, Sparkles } from "lucide-react";

const SAMPLE_PROFILE = {
  full_name: "Aarav Sharma",
  username: "aarav-dev",
  bio: "Full-Stack Developer & CS Undergrad building clean web apps, APIs, and open-source tools.",
  skills: ["React", "Node.js", "PostgreSQL", "Supabase", "TypeScript"],
};

const SAMPLE_ENTRIES = [
  {
    id: 1,
    title: "FinTrack — Personal Expense & UPI Analytics App",
    category: "Project",
    description:
      "Built a full-stack expense tracker with CSV statement parsing, monthly budget alerts, and interactive category charts.",
    evidence_url: "https://github.com",
  },
  {
    id: 2,
    title: "Smart India Hackathon — National Finalist",
    category: "Hackathon",
    description:
      "Developed a real-time civic issue reporting portal with geo-tagged photo uploads in a 36-hour sprint.",
    evidence_url: "https://github.com",
  },
  {
    id: 3,
    title: "AWS Cloud Practitioner Certification",
    category: "Certification",
    description:
      "Validated foundational cloud architecture, IAM security best practices, and serverless deployment workflows.",
    evidence_url: "https://aws.amazon.com/certification/",
  },
];

export default function SamplePortfolioPage() {
  return (
    <div style={{ maxWidth: "760px", margin: "40px auto", padding: "0 20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px", flexWrap: "wrap", gap: "10px" }}>
        <Link to="/" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.9rem" }}>
          <ArrowLeft size={16} /> Back to Home
        </Link>

        <Link
          to="/signup"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "0.45rem 0.9rem",
            backgroundColor: "var(--accent)",
            color: "#fff",
            borderRadius: "8px",
            fontSize: "0.88rem",
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          <Sparkles size={15} /> Build Yours Free
        </Link>
      </div>

      {/* Demo Banner */}
      <div
        style={{
          padding: "10px 14px",
          borderRadius: "8px",
          marginBottom: "16px",
          backgroundColor: "rgba(99,102,241,0.14)",
          border: "1px solid rgba(99,102,241,0.35)",
          color: "#a5b4fc",
          fontSize: "0.88rem",
        }}
      >
        Preview Mode — This is a sample portfolio showing how your public <strong>/u/username</strong> page looks to recruiters.
      </div>

      {/* Profile Header Card */}
      <div className="card-box">
        <h2>{SAMPLE_PROFILE.full_name}</h2>
        <p style={{ color: "#818cf8", fontWeight: 500, marginBottom: "10px" }}>
          @{SAMPLE_PROFILE.username}
        </p>
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginBottom: "14px" }}>
          {SAMPLE_PROFILE.bio}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {SAMPLE_PROFILE.skills.map((skill) => (
            <span key={skill} className="badge">
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* Sample Entries */}
      <h3 style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
        <Award size={18} color="#818cf8" /> Portfolio Entries ({SAMPLE_ENTRIES.length})
      </h3>

      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {SAMPLE_ENTRIES.map((item) => (
          <div key={item.id} className="card-box" style={{ marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
              <strong style={{ fontSize: "1.05rem" }}>{item.title}</strong>
              <div style={{ display: "flex", gap: "8px" }}>
                <span className="badge">{item.category}</span>
                <span
                  className="badge"
                  style={{
                    backgroundColor: "rgba(16,185,129,0.15)",
                    color: "#34d399",
                    borderColor: "rgba(16,185,129,0.35)",
                  }}
                >
                  Evidence linked
                </span>
              </div>
            </div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.93rem" }}>{item.description}</p>
            <div style={{ marginTop: "12px", paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
              <a
                href={item.evidence_url}
                target="_blank"
                rel="noreferrer"
                style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.88rem" }}
              >
                View Evidence <ExternalLink size={14} />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
