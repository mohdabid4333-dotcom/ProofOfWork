
import { useEffect, useRef, useState } from "react";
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

const CATEGORIES = [
  "Project",
  "Certificate",
  "Certification",
  "Hackathon",
  "Experience",
];

const EMPTY_ENTRY = {
  title: "",
  category: "Project",
  description: "",
  evidence_url: "",
};

const LABEL_STYLE = {
  display: "block",
  fontSize: "0.88rem",
  fontWeight: 600,
  marginBottom: "6px",
  color: "var(--text-main)",
};

function validateEntry(entry) {
  const title = entry.title.trim();
  const description = entry.description.trim();
  const evidenceUrl = entry.evidence_url.trim();

  if (!title) return "Please enter an entry title.";
  if (title.length > 120) {
    return "Title must be 120 characters or fewer.";
  }

  if (!CATEGORIES.includes(entry.category)) {
    return "Please select a valid category.";
  }

  if (description.length > 2000) {
    return "Description must be 2,000 characters or fewer.";
  }

  if (evidenceUrl) {
    try {
      const url = new URL(evidenceUrl);

      if (!["http:", "https:"].includes(url.protocol)) {
        return "Evidence URL must start with http:// or https://.";
      }
    } catch {
      return "Please enter a valid evidence URL.";
    }
  }

  return "";
}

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
  const [newEntry, setNewEntry] = useState({ ...EMPTY_ENTRY });
  const [editForm, setEditForm] = useState({ ...EMPTY_ENTRY });

  const [editingId, setEditingId] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [statusType, setStatusType] = useState("success");
  const [copied, setCopied] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [profileSaving, setProfileSaving] = useState(false);
  const [entrySaving, setEntrySaving] = useState(false);
  const [entryUpdating, setEntryUpdating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Refs for keyboard focus management.
  const editTitleInputRef = useRef(null);
  const editButtonRefs = useRef({});
  const focusReturnIdRef = useRef(null);
  const entriesHeadingRef = useRef(null);
  const deleteFocusTargetRef = useRef(null);

  const showStatus = (message, type = "success") => {
    setStatusMsg(message);
    setStatusType(type);
  };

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
          .select("id, full_name, username, bio, skills, is_published")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          throw new Error(`Could not load your profile: ${profileError.message}`);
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
        if (!cancelled) setLoading(false);
      }
    };

    fetchDashboardData();

    return () => {
      cancelled = true;
    };
  }, [user?.id, retryCount]);

  // Move focus into the edit form and restore it when editing ends.
  useEffect(() => {
    if (editingId !== null) {
      editTitleInputRef.current?.focus();
      return;
    }

    const returnId = focusReturnIdRef.current;
    if (returnId) {
      editButtonRefs.current[returnId]?.focus();
      focusReturnIdRef.current = null;
    }
  }, [editingId]);

  // Restore focus after a deletion succeeds or fails.
  useEffect(() => {
    if (deletingId !== null) return;

    const target = deleteFocusTargetRef.current;
    if (!target) return;

    deleteFocusTargetRef.current = null;

    if (target.type === "heading") {
      entriesHeadingRef.current?.focus();
    } else if (target.type === "entry") {
      editButtonRefs.current[target.id]?.focus();
    }
  }, [deletingId]);

  const handleRetry = () => {
    setRetryCount((count) => count + 1);
  };

  // Save profile.
  const handleProfileSave = async (e) => {
    e.preventDefault();

    if (profileSaving) return;

    setStatusMsg("");

    const cleanName = profile.full_name.trim();
    const cleanUsername = profile.username.trim().toLowerCase();
    const cleanBio = profile.bio.trim();

    if (!cleanName) {
      showStatus("Please enter your full name.", "error");
      return;
    }

    if (cleanName.length > 100) {
      showStatus("Your name must be 100 characters or fewer.", "error");
      return;
    }

    if (cleanUsername && !USERNAME_REGEX.test(cleanUsername)) {
      showStatus(
        "Username must be 3–30 characters, start with a letter or number, and contain only lowercase letters, numbers, underscores or hyphens.",
        "error"
      );
      return;
    }

    if (profile.is_published && !cleanUsername) {
      showStatus(
        "Choose a valid username before publishing your portfolio.",
        "error"
      );
      return;
    }

    if (cleanBio.length > 500) {
      showStatus("Your bio must be 500 characters or fewer.", "error");
      return;
    }

    const skillsArray = profile.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);

    setProfileSaving(true);
    showStatus("Saving your profile. Please wait.");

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
        .select("id, full_name, username, bio, skills, is_published")
        .single();

      if (error) {
        if (error.code === "23505") {
          throw new Error("This username is already taken. Choose another one.");
        }
        throw error;
      }

      setProfile({
        full_name: data.full_name || "",
        username: data.username || "",
        bio: data.bio || "",
        skills: Array.isArray(data.skills) ? data.skills.join(", ") : "",
        is_published: data.is_published ?? false,
      });

      showStatus("Your profile has been saved successfully!");
    } catch (error) {
      console.error("Profile save error:", error);
      showStatus(
        `Error saving profile: ${error.message || "Please try again."}`,
        "error"
      );
    } finally {
      setProfileSaving(false);
    }
  };

  // Create a portfolio entry.
  const handleAddEntry = async (e) => {
    e.preventDefault();

    if (entrySaving) return;

    const validationError = validateEntry(newEntry);

    if (validationError) {
      showStatus(validationError, "error");
      return;
    }

    setEntrySaving(true);
    showStatus("Adding your portfolio entry. Please wait.");

    try {
      const { data, error } = await supabase
        .from("portfolio_entries")
        .insert({
          user_id: user.id,
          title: newEntry.title.trim(),
          category: newEntry.category,
          description: newEntry.description.trim(),
          evidence_url: newEntry.evidence_url.trim() || null,
        })
        .select(
          "id, user_id, category, title, description, evidence_url, sort_order, created_at, updated_at"
        )
        .single();

      if (error) throw error;

      setEntries((previousEntries) => [data, ...previousEntries]);
      setNewEntry({ ...EMPTY_ENTRY });
      showStatus("Your portfolio entry has been added successfully!");
    } catch (error) {
      console.error("Entry creation error:", error);
      showStatus(
        `Error adding entry: ${error.message || "Please try again."}`,
        "error"
      );
    } finally {
      setEntrySaving(false);
    }
  };

  // Begin editing an entry.
  const startEditing = (item) => {
    focusReturnIdRef.current = item.id;
    setEditingId(item.id);

    setEditForm({
      title: item.title || "",
      category: item.category || "Project",
      description: item.description || "",
      evidence_url: item.evidence_url || "",
    });

    showStatus("Editing mode opened. You can now update your portfolio entry.");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({ ...EMPTY_ENTRY });
  };

  // Save changes to an existing entry.
  const handleUpdateEntry = async (e, id) => {
    e.preventDefault();

    if (entryUpdating) return;

    const validationError = validateEntry(editForm);

    if (validationError) {
      showStatus(validationError, "error");
      return;
    }

    setEntryUpdating(true);
    showStatus("Updating your portfolio entry. Please wait.");

    try {
      const { data, error } = await supabase
        .from("portfolio_entries")
        .update({
          title: editForm.title.trim(),
          category: editForm.category,
          description: editForm.description.trim(),
          evidence_url: editForm.evidence_url.trim() || null,
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .select(
          "id, user_id, category, title, description, evidence_url, sort_order, created_at, updated_at"
        )
        .single();

      if (error) throw error;

      setEntries((previousEntries) =>
        previousEntries.map((item) => (item.id === id ? data : item))
      );

      setEditingId(null);
      setEditForm({ ...EMPTY_ENTRY });
      showStatus("Portfolio entry updated successfully!");
    } catch (error) {
      console.error("Entry update error:", error);
      showStatus(
        `Error updating entry: ${error.message || "Please try again."}`,
        "error"
      );
    } finally {
      setEntryUpdating(false);
    }
  };

  // Delete an entry.
  const handleDeleteEntry = async (id) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this portfolio entry?"
    );

    if (!confirmed) return;

    deleteFocusTargetRef.current = { type: "entry", id };
    setDeletingId(id);
    showStatus("Deleting your portfolio entry. Please wait.");

    try {
      const { data, error } = await supabase
        .from("portfolio_entries")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id)
        .select("id");

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error(
          "The entry was not deleted. It may no longer exist or you may not have permission."
        );
      }

      deleteFocusTargetRef.current = { type: "heading" };
      setEntries((previousEntries) =>
        previousEntries.filter((item) => item.id !== id)
      );

      if (editingId === id) {
        setEditingId(null);
        setEditForm({ ...EMPTY_ENTRY });
      }

      showStatus("Portfolio entry deleted successfully!");
    } catch (error) {
      console.error("Entry deletion error:", error);
      showStatus(
        `Error deleting entry: ${error.message || "Please try again."}`,
        "error"
      );
    } finally {
      setDeletingId(null);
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
    if (!publicUrl) {
      showStatus("A valid username is required to copy your portfolio link.", "error");
      return;
    }

    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      showStatus("Your public portfolio link has been copied successfully!");

      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Copy link error:", error);
      setCopied(false);
      showStatus(
        "Could not copy the link automatically. Please copy it manually.",
        "error"
      );
    }
  };

  const handleLogout = async () => {
    try {
      const { error } = await signOut();

      if (error) {
        showStatus(`Error logging out: ${error.message}`, "error");
        return;
      }

      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      showStatus("Error logging out. Please try again.", "error");
    }
  };

  if (loading) {
    return (
      <main
        aria-busy="true"
        aria-live="polite"
        style={{ padding: "2rem", textAlign: "center" }}
      >
        <p role="status">Loading dashboard. Please wait.</p>
      </main>
    );
  }

  if (loadError) {
    return (
      <main style={{ maxWidth: "600px", margin: "70px auto", padding: "0 20px" }}>
        <div className="card-box">
          <h2>Unable to Load Dashboard</h2>
          <p role="alert" style={{ color: "#f87171", margin: "14px 0 20px" }}>
            {loadError}
          </p>
          <button type="button" onClick={handleRetry}>
            Try Again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: "760px", margin: "40px auto", padding: "0 20px" }}>
      {/* Header */}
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
          <h1>Proof-of-Work Dashboard</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Manage your public profile and portfolio entries
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn-secondary"
          style={{ display: "flex", alignItems: "center", gap: "6px" }}
        >
          <LogOut size={16} aria-hidden="true" /> Log Out
        </button>
      </div>

      {statusMsg && (
        <div
          role={statusType === "error" ? "alert" : "status"}
          aria-atomic="true"
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
            backgroundColor:
              statusType === "error"
                ? "rgba(239,68,68,0.15)"
                : "rgba(16,185,129,0.15)",
            color: statusType === "error" ? "#f87171" : "#34d399",
            border: "1px solid currentColor",
            fontSize: "0.9rem",
          }}
        >
          {statusMsg}
        </div>
      )}

      {/* Profile */}
      <div className="card-box">
        <h2 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <UserCheck size={18} color="#818cf8" aria-hidden="true" />
          Public Profile Details
        </h2>

        <form
          onSubmit={handleProfileSave}
          aria-busy={profileSaving}
          style={{ display: "flex", flexDirection: "column", gap: "12px" }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "12px",
            }}
          >
            <div>
              <label htmlFor="profile-full-name" style={LABEL_STYLE}>
                Full Name
              </label>
              <input
                id="profile-full-name"
                type="text"
                placeholder="Enter your full name"
                value={profile.full_name}
                onChange={(e) =>
                  setProfile({ ...profile, full_name: e.target.value })
                }
                maxLength={100}
                required
                disabled={profileSaving}
              />
            </div>

            <div>
              <label htmlFor="profile-username" style={LABEL_STYLE}>
                Username
              </label>
              <input
                id="profile-username"
                type="text"
                placeholder="e.g. mehak"
                value={profile.username}
                onChange={(e) =>
                  setProfile({ ...profile, username: e.target.value })
                }
                minLength={3}
                maxLength={30}
                autoComplete="username"
                aria-describedby="profile-username-help"
                disabled={profileSaving}
              />
            </div>
          </div>

          <p
            id="profile-username-help"
            style={{ margin: "-4px 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}
          >
            Username: 3–30 characters. Start with a letter or number.
            Use lowercase letters, numbers, underscores or hyphens.
          </p>

          <div>
            <label htmlFor="profile-skills" style={LABEL_STYLE}>
              Skills
            </label>
            <input
              id="profile-skills"
              type="text"
              placeholder="e.g. React, JavaScript, Python"
              value={profile.skills}
              onChange={(e) =>
                setProfile({ ...profile, skills: e.target.value })
              }
              aria-describedby="profile-skills-help"
              disabled={profileSaving}
            />
            <p
              id="profile-skills-help"
              style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}
            >
              Separate multiple skills with commas.
            </p>
          </div>

          <div>
            <label htmlFor="profile-bio" style={LABEL_STYLE}>
              Short Bio
            </label>
            <textarea
              id="profile-bio"
              placeholder="Write a brief bio about what you build or focus on"
              rows="3"
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              maxLength={500}
              aria-describedby="profile-bio-count"
              disabled={profileSaving}
            />
            <p
              id="profile-bio-count"
              style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-muted)", textAlign: "right" }}
            >
              {profile.bio.length}/500 characters
            </p>
          </div>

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
                if (
                  e.target.checked &&
                  !USERNAME_REGEX.test(profile.username.trim().toLowerCase())
                ) {
                  showStatus(
                    "Enter a valid username before publishing your portfolio.",
                    "error"
                  );
                  return;
                }

                setStatusMsg("");
                setProfile({ ...profile, is_published: e.target.checked });
              }}
              style={{ width: "auto" }}
            />
            Publish my portfolio publicly (/u/{profile.username || "username"})
          </label>

          <button type="submit" disabled={profileSaving} style={{ alignSelf: "flex-start" }}>
            {profileSaving ? "Saving Profile..." : "Save Profile"}
          </button>
        </form>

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
              <strong style={{ color: "var(--text-main)" }}>{publicUrl}</strong>
              {!profile.is_published && (
                <span style={{ marginLeft: "8px", color: "#fbbf24" }}>
                  (Draft — not public)
                </span>
              )}
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={handleCopyLink}
                className="btn-secondary"
                aria-label={copied ? "Portfolio link copied" : "Copy public portfolio link"}
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                {copied ? "Copied!" : "Copy Link"}
              </button>

              {profile.is_published && (
                <a
                  href={publicPath}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open public portfolio in a new tab"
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
                  Open Portfolio <ExternalLink size={15} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Entry */}
      <div className="card-box">
        <h2 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <PlusCircle size={18} color="#818cf8" aria-hidden="true" />
          Add New Proof of Work
        </h2>

        <form
          onSubmit={handleAddEntry}
          aria-busy={entrySaving}
          style={{ display: "flex", flexDirection: "column", gap: "12px" }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "2fr 1fr",
              gap: "12px",
            }}
          >
            <div>
              <label htmlFor="new-entry-title" style={LABEL_STYLE}>
                Title
              </label>
              <input
                id="new-entry-title"
                type="text"
                placeholder="e.g. Portfolio Website"
                value={newEntry.title}
                onChange={(e) =>
                  setNewEntry({ ...newEntry, title: e.target.value })
                }
                maxLength={120}
                required
                aria-describedby="new-entry-title-help"
                disabled={entrySaving}
              />
              <p
                id="new-entry-title-help"
                style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}
              >
                Max 120 characters.
              </p>
            </div>

            <div>
              <label htmlFor="new-entry-category" style={LABEL_STYLE}>
                Category
              </label>
              <select
                id="new-entry-category"
                value={newEntry.category}
                onChange={(e) =>
                  setNewEntry({ ...newEntry, category: e.target.value })
                }
                disabled={entrySaving}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="new-entry-description" style={LABEL_STYLE}>
              Description
            </label>
            <textarea
              id="new-entry-description"
              placeholder="Describe what you built, solved, or achieved..."
              rows="3"
              value={newEntry.description}
              onChange={(e) =>
                setNewEntry({ ...newEntry, description: e.target.value })
              }
              maxLength={2000}
              aria-describedby="new-entry-description-count"
              disabled={entrySaving}
            />
            <p
              id="new-entry-description-count"
              style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-muted)", textAlign: "right" }}
            >
              {newEntry.description.length}/2000 characters
            </p>
          </div>

          <div>
            <label htmlFor="new-entry-evidence-url" style={LABEL_STYLE}>
              Evidence URL (optional)
            </label>
            <input
              id="new-entry-evidence-url"
              type="url"
              placeholder="https://github.com/username/repo"
              value={newEntry.evidence_url}
              onChange={(e) =>
                setNewEntry({ ...newEntry, evidence_url: e.target.value })
              }
              aria-describedby="new-entry-evidence-help"
              disabled={entrySaving}
            />
            <p
              id="new-entry-evidence-help"
              style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}
            >
              GitHub repo, live link, or certificate starting with http:// or https://.
            </p>
          </div>

          <button type="submit" disabled={entrySaving} style={{ alignSelf: "flex-start" }}>
            {entrySaving ? "Adding Entry..." : "Add Portfolio Entry"}
          </button>
        </form>
      </div>

      {/* Existing Entries */}
      <h2 ref={entriesHeadingRef} tabIndex={-1} style={{ marginTop: "28px" }}>
        Your Portfolio Entries ({entries.length})
      </h2>

      {entries.length === 0 ? (
        <div className="card-box" style={{ textAlign: "center", color: "var(--text-muted)" }}>
          No entries yet. Add your first proof of work above!
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {entries.map((item) => (
            <div key={item.id} className="card-box" aria-busy={deletingId === item.id} style={{ marginBottom: 0 }}>
              {editingId === item.id ? (
                <form
                  onSubmit={(e) => handleUpdateEntry(e, item.id)}
                  aria-busy={entryUpdating}
                  style={{ display: "flex", flexDirection: "column", gap: "12px" }}
                >
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "2fr 1fr",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <label htmlFor={`edit-title-${item.id}`} style={LABEL_STYLE}>
                        Title
                      </label>
                      <input
                        ref={editTitleInputRef}
                        id={`edit-title-${item.id}`}
                        type="text"
                        placeholder="Entry title"
                        value={editForm.title}
                        onChange={(e) =>
                          setEditForm({ ...editForm, title: e.target.value })
                        }
                        maxLength={120}
                        required
                        aria-describedby={`edit-title-help-${item.id}`}
                        disabled={entryUpdating}
                      />
                      <p
                        id={`edit-title-help-${item.id}`}
                        style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}
                      >
                        Max 120 characters.
                      </p>
                    </div>

                    <div>
                      <label htmlFor={`edit-category-${item.id}`} style={LABEL_STYLE}>
                        Category
                      </label>
                      <select
                        id={`edit-category-${item.id}`}
                        value={editForm.category}
                        onChange={(e) =>
                          setEditForm({ ...editForm, category: e.target.value })
                        }
                        disabled={entryUpdating}
                      >
                        {CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor={`edit-description-${item.id}`} style={LABEL_STYLE}>
                      Description
                    </label>
                    <textarea
                      id={`edit-description-${item.id}`}
                      placeholder="Describe what you built, solved, or achieved..."
                      rows="3"
                      value={editForm.description}
                      onChange={(e) =>
                        setEditForm({ ...editForm, description: e.target.value })
                      }
                      maxLength={2000}
                      aria-describedby={`edit-description-count-${item.id}`}
                      disabled={entryUpdating}
                    />
                    <p
                      id={`edit-description-count-${item.id}`}
                      style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-muted)", textAlign: "right" }}
                    >
                      {editForm.description.length}/2000 characters
                    </p>
                  </div>

                  <div>
                    <label htmlFor={`edit-evidence-${item.id}`} style={LABEL_STYLE}>
                      Evidence URL (optional)
                    </label>
                    <input
                      id={`edit-evidence-${item.id}`}
                      type="url"
                      placeholder="https://github.com/username/repo"
                      value={editForm.evidence_url}
                      onChange={(e) =>
                        setEditForm({ ...editForm, evidence_url: e.target.value })
                      }
                      aria-describedby={`edit-evidence-help-${item.id}`}
                      disabled={entryUpdating}
                    />
                    <p
                      id={`edit-evidence-help-${item.id}`}
                      style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}
                    >
                      Must start with http:// or https://.
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button type="submit" disabled={entryUpdating} style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <Check size={15} aria-hidden="true" />
                      {entryUpdating ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      onClick={cancelEditing}
                      className="btn-secondary"
                      disabled={entryUpdating}
                      style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                    >
                      <X size={15} aria-hidden="true" /> Cancel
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
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          flexWrap: "wrap",
                          marginBottom: "6px",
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

                      <p style={{ color: "var(--text-muted)", fontSize: "0.93rem", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                        {item.description}
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                      <button
                        type="button"
                        ref={(element) => {
                          if (element) {
                            editButtonRefs.current[item.id] = element;
                          } else {
                            delete editButtonRefs.current[item.id];
                          }
                        }}
                        onClick={() => startEditing(item)}
                        className="btn-secondary"
                        disabled={Boolean(deletingId)}
                        title="Edit entry"
                        aria-label={`Edit ${item.title}`}
                        style={{ padding: "6px 10px" }}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(item.id)}
                        className="btn-danger"
                        disabled={Boolean(deletingId)}
                        title="Delete entry"
                        aria-label={
                          deletingId === item.id
                            ? `Deleting ${item.title}`
                            : `Delete ${item.title}`
                        }
                        aria-busy={deletingId === item.id}
                        style={{ padding: "6px 10px" }}
                      >
                        {deletingId === item.id ? "..." : <Trash2 size={15} aria-hidden="true" />}
                      </button>
                    </div>
                  </div>

                  {item.evidence_url && (
                    <div style={{ marginTop: "12px", paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
                      <a
                        href={item.evidence_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`View evidence for ${item.title} (opens in a new tab)`}
                        style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.88rem" }}
                      >
                        View Evidence <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
