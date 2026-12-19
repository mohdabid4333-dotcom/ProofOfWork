
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ExternalLink, ArrowLeft, Award } from "lucide-react";
import { supabase } from "../lib/supabase";

const CATEGORIES = [
  "All",
  "Project",
  "Certificate",
  "Certification",
  "Hackathon",
  "Experience",
];

export default function PublicPortfolioPage() {
  const { username } = useParams();

  const [profile, setProfile] = useState(null);
  const [entries, setEntries] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isActive = true;

    const fetchPublicPortfolio = async () => {
      setLoading(true);
      setNotFound(false);
      setError("");
      setProfile(null);
      setEntries([]);
      setSelectedCategory("All");

      try {
        if (!username || !username.trim()) {
          if (isActive) {
            setNotFound(true);
            setLoading(false);
          }
          return;
        }

        // Fetch only the profile fields required by this page.
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, username, bio, skills")
          .eq("username", username.toLowerCase().trim())
          .eq("is_published", true)
          .maybeSingle();

        if (!isActive) return;

        if (profileError) {
          throw profileError;
        }

        // No matching published profile is a genuine not-found result.
        if (!profileData) {
          setNotFound(true);
          return;
        }

        // Fetch only the public portfolio entry fields required by this page.
        const { data: entriesData, error: entriesError } = await supabase
          .from("portfolio_entries")
          .select(
            "id, category, title, description, evidence_url, created_at"
          )
          .eq("user_id", profileData.id)
          .order("created_at", { ascending: false });

        if (!isActive) return;

        if (entriesError) {
          throw entriesError;
        }

        setProfile(profileData);
        setEntries(entriesData || []);
      } catch (err) {
        console.error("Public portfolio loading error:", err);

        if (isActive) {
          setProfile(null);
          setEntries([]);
          setError(
            "We couldn't load this portfolio right now. Please check your internet connection and try again."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    fetchPublicPortfolio();

    return () => {
      isActive = false;
    };
  }, [username, retryCount]);

  // Retry loading after a temporary network or database failure.
  const handleRetry = () => {
    setRetryCount((count) => count + 1);
  };

  // Filter entries based on the active category tab.
  const filteredEntries =
    selectedCategory === "All"
      ? entries
      : entries.filter(
          (item) =>
            item.category?.toLowerCase() === selectedCategory.toLowerCase()
        );

  if (loading) {
    return (
      <main
        aria-busy="true"
        aria-live="polite"
        style={{ padding: "2.5rem", textAlign: "center" }}
      >
        <p role="status">Loading portfolio. Please wait.</p>
      </main>
    );
  }

  if (error) {
    return (
      <main
        style={{
          maxWidth: "600px",
          margin: "60px auto",
          padding: "0 20px",
          textAlign: "center",
        }}
      >
        <div className="card-box">
          <h1>Unable to Load Portfolio</h1>

          <p
            role="alert"
            style={{ color: "var(--text-muted)", margin: "10px 0 20px" }}
          >
            {error}
          </p>

          <button type="button" onClick={handleRetry}>
            Try Again
          </button>

          <div style={{ marginTop: "18px" }}>
            <Link to="/">Back to Home</Link>
          </div>
        </div>
      </main>
    );
  }

  if (notFound || !profile) {
    return (
      <main
        style={{
          maxWidth: "600px",
          margin: "60px auto",
          padding: "0 20px",
          textAlign: "center",
        }}
      >
        <div className="card-box">
          <h1>Profile Not Found</h1>

          <p style={{ color: "var(--text-muted)", margin: "10px 0 20px" }}>
            No published portfolio exists for{" "}
            <strong>@{username}</strong>.
          </p>

          <Link to="/">Back to Home</Link>
        </div>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: "760px", margin: "40px auto", padding: "0 20px" }}>
      <div style={{ marginBottom: "18px" }}>
        <Link
          to="/dashboard"
          aria-label="Back to Dashboard"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "0.9rem",
          }}
        >
          <ArrowLeft size={16} aria-hidden="true" /> Back to Dashboard
        </Link>
      </div>

      {/* Profile Header Card */}
      <div className="card-box">
        <h1>{profile.full_name || `@${profile.username}`}</h1>

        <p
          style={{
            color: "#818cf8",
            fontWeight: 500,
            marginBottom: "10px",
          }}
        >
          @{profile.username}
        </p>

        {profile.bio && (
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.95rem",
              marginBottom: "14px",
            }}
          >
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
        <h2
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            margin: 0,
          }}
        >
          <Award size={18} color="#818cf8" aria-hidden="true" /> Portfolio Entries (
          {filteredEntries.length})
        </h2>

        <div
          role="group"
          aria-label="Filter portfolio entries by category"
          style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}
        >
          {CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;

            const count =
              category === "All"
                ? entries.length
                : entries.filter(
                    (entry) =>
                      entry.category?.toLowerCase() === category.toLowerCase()
                  ).length;

            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={isActive}
                aria-label={`${category} category, ${count} ${count === 1 ? "entry" : "entries"}`}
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

        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          style={{
            position: "absolute",
            width: "1px",
            height: "1px",
            padding: 0,
            margin: "-1px",
            overflow: "hidden",
            clip: "rect(0, 0, 0, 0)",
            whiteSpace: "nowrap",
            border: 0,
          }}
        >
          Showing {filteredEntries.length}{" "}
          {filteredEntries.length === 1 ? "entry" : "entries"}.
        </p>
      </div>

      {/* Filtered Work Entries */}
      {filteredEntries.length === 0 ? (
        <div
          className="card-box"
          style={{ color: "var(--text-muted)", textAlign: "center" }}
        >
          {entries.length === 0
            ? "No portfolio entries added yet."
            : `No entries found under "${selectedCategory}".`}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {filteredEntries.map((item) => (
            <div
              key={item.id}
              className="card-box"
              style={{ marginBottom: 0 }}
            >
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
                <h3
                  style={{
                    fontSize: "1.05rem",
                    margin: 0,
                    color: "var(--text-main)",
                  }}
                >
                  {item.title}
                </h3>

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
                    {item.evidence_url
                      ? "Evidence linked"
                      : "Self-reported"}
                  </span>
                </div>
              </div>

              <p
                style={{
                  color: "var(--text-muted)",
                  fontSize: "0.93rem",
                }}
              >
                {item.description}
              </p>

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
                    rel="noopener noreferrer"
                    aria-label={`View evidence for ${item.title} (opens in a new tab)`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "0.88rem",
                    }}
                  >
                    View Evidence <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
