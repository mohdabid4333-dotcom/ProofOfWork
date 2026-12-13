import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ExternalLink, ArrowLeft, Award } from "lucide-react";
import { supabase } from "../lib/supabase";

const CATEGORIES = ["All", "Project", "Certification", "Hackathon", "Experience"];

export default function PublicPortfolioPage() {
  const { username } = useParams();
  const [profile, setProfile] = useState(null);
  const [entries, setEntries] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (username) {
      fetchPublicPortfolio();
    }
  }, [username]);

  const fetchPublicPortfolio = async () => {
    setLoading(true);
    setNotFound(false);

    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", username.toLowerCase().trim())
      .eq("is_published", true)
      .single();

    if (profileError || !profileData) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setProfile(profileData);

    const { data: entriesData } = await supabase
      .from("portfolio_entries")
      .select("*")
      .eq("user_id", profileData.id)
      .order("created_at", { ascending: false });

    setEntries(entriesData || []);
    setLoading(false);
  };

  // Filter entries based on active category tab
  const filteredEntries =
    selectedCategory === "All"
      ? entries
      : entries.filter(
          (item) => item.category?.toLowerCase() === selectedCategory.toLowerCase()
        );

  if (loading) {
    return <p style={{ padding: "2.5rem", textAlign: "center" }}>Loading portfolio...</p>;
  }

  if (notFound) {
    return (
      <div style={{ maxWidth: "600px", margin: "60px auto", padding: "0 20px", textAlign: "center" }}>
        <div className="card-box">
          <h2>Profile Not Found</h2>
          <p style={{ color: "var(--text-muted)", margin: "10px 0 20px" }}>
            No published portfolio exists for <strong>@{username}</strong>.
          </p>
          <Link to="/dashboard">Go to Dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "760px", margin: "40px auto", padding: "0 20px" }}>
      <div style={{ marginBottom: "18px" }}>
        <Link
          to="/dashboard"
          style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.9rem" }}
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
      </div>

      {/* Profile Header Card */}
      <div className="card-box">
        <h2>{profile.full_name || `@${profile.username}`}</h2>
        <p style={{ color: "#818cf8", fontWeight: 500, marginBottom: "10px" }}>
          @{profile.username}
        </p>
        {profile.bio && (
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginBottom: "14px" }}>
            {profile.bio}
          </p>
        )}
        {Array.isArray(profile.skills) && profile.skills.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {profile.skills.map((skill, idx) => (
              <span key={idx} className="badge">
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Section Header + Category Filter Tabs */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <h3 style={{ display: "flex", alignItems: "center", gap: "8px", margin: 0 }}>
          <Award size={18} color="#818cf8" /> Portfolio Entries ({filteredEntries.length})
        </h3>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            const count =
              category === "All"
                ? entries.length
                : entries.filter(
                    (e) => e.category?.toLowerCase() === category.toLowerCase()
                  ).length;

            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                style={{
                  padding: "0.35rem 0.75rem",
                  fontSize: "0.83rem",
                  borderRadius: "999px",
                  backgroundColor: isActive ? "var(--accent)" : "#27272a",
                  color: isActive ? "#ffffff" : "var(--text-muted)",
                  border: isActive
                    ? "1px solid var(--accent)"
                    : "1px solid var(--border-subtle)",
                }}
              >
                {category} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtered Work Entries */}
      {filteredEntries.length === 0 ? (
        <div className="card-box" style={{ color: "var(--text-muted)", textAlign: "center" }}>
          {entries.length === 0
            ? "No portfolio entries added yet."
            : `No entries found under "${selectedCategory}".`}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {filteredEntries.map((item) => (
            <div key={item.id} className="card-box" style={{ marginBottom: 0 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginBottom: "8px",
                }}
              >
                <strong style={{ fontSize: "1.05rem" }}>{item.title}</strong>
                <div style={{ display: "flex", gap: "8px" }}>
                  <span className="badge">{item.category}</span>
                  <span
                    className="badge"
                    style={{
                      backgroundColor: item.evidence_url
                        ? "rgba(16,185,129,0.15)"
                        : "rgba(161,161,170,0.15)",
                      color: item.evidence_url ? "#34d399" : "#a1a1aa",
                      borderColor: item.evidence_url
                        ? "rgba(16,185,129,0.35)"
                        : "rgba(161,161,170,0.3)",
                    }}
                  >
                    {item.evidence_url ? "Evidence linked" : "Self-reported"}
                  </span>
                </div>
              </div>
              <p style={{ color: "var(--text-muted)", fontSize: "0.93rem" }}>{item.description}</p>
              {item.evidence_url && (
                <div
                  style={{
                    marginTop: "12px",
                    paddingTop: "10px",
                    borderTop: "1px solid var(--border-subtle)",
                  }}
                >
                  <a
                    href={item.evidence_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "0.88rem",
                    }}
                  >
                    View Evidence <ExternalLink size={14} />
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
