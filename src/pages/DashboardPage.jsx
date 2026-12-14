
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogOut,
  PlusCircle,
  Trash2,
  ExternalLink,
  UserCheck,
  Copy,
  Check,
  Pencil,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

const USERNAME_REGEX = /^[a-z0-9][a-z0-9_-]{2,29}$/;

export default function DashboardPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    full_name: "",
    username: "",
    bio: "",
    skills: "",
    is_published: false,
  });

  const [entries, setEntries] = useState([]);

  const [newEntry, setNewEntry] = useState({
    title: "",
    category: "Project",
    description: "",
    evidence_url: "",
  });

  const [editingId, setEditingId] = useState(null);

  const [editForm, setEditForm] = useState({
    title: "",
    category: "Project",
    description: "",
    evidence_url: "",
  });

  const [statusMsg, setStatusMsg] = useState("");
  const [copied, setCopied] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [profileSaving, setProfileSaving] = useState(false);

  // Load profile and portfolio entries.
  useEffect(() => {
    let cancelled = false;

    const fetchDashboardData = async () => {
      setLoading(true);
      setLoadError("");

      try {
        if (!user?.id) {
          throw new Error("You must be logged in to access the dashboard.");
        }

        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select(
            "id, full_name, username, bio, skills, is_published"
          )
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          throw new Error(
            `Could not load your profile: ${profileError.message}`
          );
        }

        if (!profileData) {
          throw new Error(
            "Your profile record could not be found. Please contact support."
          );
        }

        const { data: entriesData, error: entriesError } = await supabase
          .from("portfolio_entries")
          .select(
            "id, user_id, category, title, description, evidence_url, sort_order, created_at, updated_at"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (entriesError) {
          throw new Error(
            `Could not load your portfolio entries: ${entriesError.message}`
          );
        }

        if (cancelled) return;

        setProfile({
          full_name: profileData.full_name || "",
          username: profileData.username || "",
          bio: profileData.bio || "",
          skills: Array.isArray(profileData.skills)
            ? profileData.skills.join(", ")
            : "",
          is_published: profileData.is_published ?? false,
        });

        setEntries(entriesData || []);
      } catch (error) {
        console.error("Dashboard loading error:", error);

        if (!cancelled) {
          setLoadError(
            error.message || "Something went wrong while loading your dashboard."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      cancelled = true;
    };
  }, [user?.id, retryCount]);

  const handleRetry = () => {
    setRetryCount((count) => count + 1);
  };

  // Save profile with validation and error handling.
  const handleProfileSave = async (e) => {
    e.preventDefault();

    if (profileSaving) return;

    setStatusMsg("");

    const cleanName = profile.full_name.trim();
    const cleanUsername = profile.username.trim().toLowerCase();
    const cleanBio = profile.bio.trim();

    if (!cleanName) {
      setStatusMsg("Error: Please enter your full name.");
      return;
    }

    if (cleanName.length > 100) {
      setStatusMsg("Error: Your name must be 100 characters or fewer.");
      return;
    }

    // Username can remain empty while the portfolio is unpublished.
    if (cleanUsername && !USERNAME_REGEX.test(cleanUsername)) {
      setStatusMsg(
        "Error: Username must be 3–30 characters, start with a letter or number, and contain only lowercase letters, numbers, underscores or hyphens."
      );
      return;
    }

    if (profile.is_published && !cleanUsername) {
      setStatusMsg(
        "Error: Choose a valid username before publishing your portfolio."
      );
      return;
    }

    if (cleanBio.length > 500) {
      setStatusMsg("Error: Your bio must be 500 characters or fewer.");
      return;
    }

    const skillsArray = profile.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);

    setProfileSaving(true);

    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({
          full_name: cleanName,
          username: cleanUsername || null,
          bio: cleanBio,
          skills: skillsArray,
          is_published: profile.is_published,
        })
        .eq("id", user.id)
        .select(
          "id, full_name, username, bio, skills, is_published"
        )
        .single();

      if (error) {
        if (error.code === "23505") {
          throw new Error(
            "This username is already taken. Please choose another one."
          );
        }

        throw error;
      }

      setProfile({
        full_name: data.full_name || "",
        username: data.username || "",
        bio: data.bio || "",
        skills: Array.isArray(data.skills)
          ? data.skills.join(", ")
          : "",
        is_published: data.is_published ?? false,
      });

      setStatusMsg("Profile saved successfully!");
    } catch (error) {
      console.error("Profile save error:", error);

      setStatusMsg(
        "Error saving profile: " +
          (error.message || "Something went wrong. Please try again.")
      );
    } finally {
      setProfileSaving(false);
    }
  };

  // Add portfolio entry.
  const handleAddEntry = async (e) => {
    e.preventDefault();
    setStatusMsg("");

    const { data, error } = await supabase
      .from("portfolio_entries")
      .insert([
        {
          title: newEntry.title,
          category: newEntry.category,
          description: newEntry.description,
          evidence_url: newEntry.evidence_url || null,
          user_id: user.id,
        },
      ])
      .select()
      .single();

    if (error) {
      setStatusMsg("Error adding entry: " + error.message);
    } else {
      setEntries((previousEntries) => [data, ...previousEntries]);

      setNewEntry({
        title: "",
        category: "Project",
        description: "",
        evidence_url: "",
      });

      setStatusMsg("Proof of work added!");
    }
  };

  const startEditing = (item) => {
    setEditingId(item.id);

    setEditForm({
      title: item.title || "",
      category: item.category || "Project",
      description: item.description || "",
      evidence_url: item.evidence_url || "",
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  // Update portfolio entry.
  const handleUpdateEntry = async (e, id) => {
    e.preventDefault();
    setStatusMsg("");

    const { data, error } = await supabase
      .from("portfolio_entries")
      .update({
        title: editForm.title,
        category: editForm.category,
        description: editForm.description,
        evidence_url: editForm.evidence_url || null,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      setStatusMsg("Error updating entry: " + error.message);
    } else {
      setEntries((previousEntries) =>
        previousEntries.map((item) => (item.id === id ? data : item))
      );

      setEditingId(null);
      setStatusMsg("Entry updated successfully!");
    }
  };

  // Delete portfolio entry.
  const handleDeleteEntry = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this portfolio entry?"
    );

    if (!confirmed) return;

    setStatusMsg("");

    const { error } = await supabase
      .from("portfolio_entries")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setStatusMsg("Error deleting entry: " + error.message);
    } else {
      setEntries((previousEntries) =>
        previousEntries.filter((item) => item.id !== id)
      );

      if (editingId === id) {
        setEditingId(null);
      }

      setStatusMsg("Entry deleted.");
    }
  };

  const cleanUsername = profile.username.trim().toLowerCase();

  const validUsername = USERNAME_REGEX.test(cleanUsername);

  const publicPath = validUsername ? `/u/${cleanUsername}` : "";

  const publicUrl =
    typeof window !== "undefined" && publicPath
      ? `${window.location.origin}${publicPath}`
      : "";

  const handleCopyLink = async () => {
    if (!publicUrl) return;

    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);

      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMsg(
        "Could not copy link automatically. Please copy it manually."
      );
    }
  };

  const handleLogout = async () => {
    try {
      const { error } = await signOut();

      if (error) {
        setStatusMsg("Error logging out: " + error.message);
        return;
      }

      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      setStatusMsg("Error logging out. Please try again.");
    }
  };

  // Initial loading state.
  if (loading) {
    return (
      <p style={{ padding: "2rem", textAlign: "center" }}>
        Loading dashboard...
      </p>
    );
  }

  // Dashboard loading error state.
  if (loadError) {
    return (
      <div
        style={{
          maxWidth: "600px",
          margin: "70px auto",
          padding: "0 20px",
        }}
      >
        <div className="card-box">
          <h2>Unable to Load Dashboard</h2>

          <p
            role="alert"
            style={{
              color: "#f87171",
              margin: "14px 0 20px",
              lineHeight: 1.6,
            }}
          >
            {loadError}
          </p>

          <button type="button" onClick={handleRetry}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: "760px",
        margin: "40px auto",
        padding: "0 20px",
      }}
    >
      {/* Top Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "24px",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h2>Proof-of-Work Dashboard</h2>

          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Manage your public profile and portfolio entries
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn-secondary"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <LogOut size={16} /> Log Out
        </button>
      </div>

      {statusMsg && (
        <div
          role="status"
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
            backgroundColor: statusMsg.startsWith("Error")
              ? "rgba(239,68,68,0.15)"
              : "rgba(16,185,129,0.15)",
            color: statusMsg.startsWith("Error")
              ? "#f87171"
              : "#34d399",
            border: "1px solid currentColor",
            fontSize: "0.9rem",
          }}
        >
          {statusMsg}
        </div>
      )}

      {/* Profile Section */}
      <div className="card-box">
        <h3
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <UserCheck size={18} color="#818cf8" />
          Public Profile Details
        </h3>

        <form
          onSubmit={handleProfileSave}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
            }}
          >
            <input
              type="text"
              placeholder="Full Name"
              value={profile.full_name}
              onChange={(e) =>
                setProfile({ ...profile, full_name: e.target.value })
              }
              maxLength={100}
              required
              disabled={profileSaving}
            />

            <input
              type="text"
              placeholder="Username (e.g. mehak)"
              value={profile.username}
              onChange={(e) =>
                setProfile({ ...profile, username: e.target.value })
              }
              minLength={3}
              maxLength={30}
              autoComplete="username"
              disabled={profileSaving}
            />
          </div>

          <p
            style={{
              margin: "-4px 0 0",
              fontSize: "0.8rem",
              color: "var(--text-muted)",
            }}
          >
            Username: 3–30 characters. Start with a letter or number.
            Use lowercase letters, numbers, underscores or hyphens.
          </p>

          <input
            type="text"
            placeholder="Skills (comma separated, e.g. React, JavaScript, Python)"
            value={profile.skills}
            onChange={(e) =>
              setProfile({ ...profile, skills: e.target.value })
            }
            disabled={profileSaving}
          />

          <textarea
            placeholder="Short Bio"
            rows="3"
            value={profile.bio}
            onChange={(e) =>
              setProfile({ ...profile, bio: e.target.value })
            }
            maxLength={500}
            disabled={profileSaving}
          />

          <p
            style={{
              margin: "-6px 0 0",
              fontSize: "0.8rem",
              color: "var(--text-muted)",
              textAlign: "right",
            }}
          >
            {profile.bio.length}/500 characters
          </p>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "0.9rem",
              color: "var(--text-muted)",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={profile.is_published}
              disabled={profileSaving}
              onChange={(e) => {
                if (e.target.checked) {
                  const username = profile.username.trim().toLowerCase();

                  if (!USERNAME_REGEX.test(username)) {
                    setStatusMsg(
                      "Error: Enter a valid username before publishing your portfolio."
                    );
                    return;
                  }
                }

                setStatusMsg("");

                setProfile({
                  ...profile,
                  is_published: e.target.checked,
                });
              }}
              style={{ width: "auto" }}
            />

            Publish my portfolio publicly (/u/
            {profile.username || "username"})
          </label>

          <button
            type="submit"
            disabled={profileSaving}
            style={{ alignSelf: "flex-start" }}
          >
            {profileSaving ? "Saving Profile..." : "Save Profile"}
          </button>
        </form>

        {/* Share Bar */}
        {validUsername && (
          <div
            style={{
              marginTop: "16px",
              paddingTop: "14px",
              borderTop: "1px solid var(--border-subtle)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
              Public link:{" "}
              <strong style={{ color: "var(--text-main)" }}>
                {publicUrl}
              </strong>

              {!profile.is_published && (
                <span style={{ marginLeft: "8px", color: "#fbbf24" }}>
                  (Draft — save with Publish enabled to make public)
                </span>
              )}
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={handleCopyLink}
                className="btn-secondary"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "0.5rem 0.9rem",
                }}
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? "Copied!" : "Copy Link"}
              </button>

              {profile.is_published && (
                <a
                  href={publicPath}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "0.5rem 0.9rem",
                    backgroundColor: "var(--accent)",
                    color: "#ffffff",
                    borderRadius: "8px",
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  Open Portfolio <ExternalLink size={15} />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Proof of Work Section */}
      <div className="card-box">
        <h3
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <PlusCircle size={18} color="#818cf8" />
          Add New Proof of Work
        </h3>

        <form
          onSubmit={handleAddEntry}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "2fr 1fr",
              gap: "12px",
            }}
          >
            <input
              type="text"
              placeholder="Title (e.g. E-Commerce React App)"
              value={newEntry.title}
              onChange={(e) =>
                setNewEntry({ ...newEntry, title: e.target.value })
              }
              required
            />

            <select
              value={newEntry.category}
              onChange={(e) =>
                setNewEntry({ ...newEntry, category: e.target.value })
              }
            >
              <option value="Project">Project</option>
              <option value="Certification">Certification</option>
              <option value="Hackathon">Hackathon</option>
              <option value="Experience">Experience</option>
            </select>
          </div>

          <textarea
            placeholder="Describe what you built, solved, or achieved..."
            rows="3"
            value={newEntry.description}
            onChange={(e) =>
              setNewEntry({ ...newEntry, description: e.target.value })
            }
            required
          />

          <input
            type="url"
            placeholder="Evidence URL (GitHub repo, Live link, or Certificate — optional)"
            value={newEntry.evidence_url}
            onChange={(e) =>
              setNewEntry({ ...newEntry, evidence_url: e.target.value })
            }
          />

          <button type="submit" style={{ alignSelf: "flex-start" }}>
            Publish Entry
          </button>
        </form>
      </div>

      {/* Existing Entries List */}
      <h3 style={{ marginTop: "28px" }}>
        Your Portfolio Entries ({entries.length})
      </h3>

      {entries.length === 0 ? (
        <div
          className="card-box"
          style={{
            textAlign: "center",
            color: "var(--text-muted)",
          }}
        >
          No entries yet. Add your first proof of work above!
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          {entries.map((item) => (
            <div
              key={item.id}
              className="card-box"
              style={{ marginBottom: 0 }}
            >
              {editingId === item.id ? (
                <form
                  onSubmit={(e) => handleUpdateEntry(e, item.id)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "2fr 1fr",
                      gap: "12px",
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Title"
                      value={editForm.title}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          title: e.target.value,
                        })
                      }
                      required
                    />

                    <select
                      value={editForm.category}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          category: e.target.value,
                        })
                      }
                    >
                      <option value="Project">Project</option>
                      <option value="Certification">Certification</option>
                      <option value="Hackathon">Hackathon</option>
                      <option value="Experience">Experience</option>
                    </select>
                  </div>

                  <textarea
                    placeholder="Description"
                    rows="3"
                    value={editForm.description}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        description: e.target.value,
                      })
                    }
                    required
                  />

                  <input
                    type="url"
                    placeholder="Evidence URL (optional)"
                    value={editForm.evidence_url}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        evidence_url: e.target.value,
                      })
                    }
                  />

                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="submit"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Check size={15} /> Save Changes
                    </button>

                    <button
                      type="button"
                      onClick={cancelEditing}
                      className="btn-secondary"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <X size={15} /> Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          flexWrap: "wrap",
                          marginBottom: "6px",
                        }}
                      >
                        <strong style={{ fontSize: "1.05rem" }}>
                          {item.title}
                        </strong>

                        <span className="badge">{item.category}</span>

                        <span
                          className="badge"
                          style={{
                            backgroundColor: item.evidence_url
                              ? "rgba(16,185,129,0.15)"
                              : "rgba(161,161,170,0.15)",
                            color: item.evidence_url
                              ? "#34d399"
                              : "#a1a1aa",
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

                      <p
                        style={{
                          color: "var(--text-muted)",
                          fontSize: "0.93rem",
                        }}
                      >
                        {item.description}
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        className="btn-secondary"
                        style={{
                          padding: "6px 10px",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                        title="Edit entry"
                        aria-label={`Edit ${item.title}`}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(item.id)}
                        className="btn-danger"
                        style={{
                          padding: "6px 10px",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                        title="Delete entry"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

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
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
