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

export default function DashboardPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    full_name: "",
    username: "",
    bio: "",
    skills: "",
    is_published: true,
  });
  const [entries, setEntries] = useState([]);
  const [newEntry, setNewEntry] = useState({
    title: "",
    category: "Project",
    description: "",
    evidence_url: "",
  });

  // Inline Edit States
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

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    setLoading(true);
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (profileData) {
      setProfile({
        full_name: profileData.full_name || "",
        username: profileData.username || "",
        bio: profileData.bio || "",
        skills: Array.isArray(profileData.skills) ? profileData.skills.join(", ") : "",
        is_published: profileData.is_published ?? true,
      });
    }

    const { data: entriesData } = await supabase
      .from("portfolio_entries")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (entriesData) {
      setEntries(entriesData);
    }
    setLoading(false);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setStatusMsg("");

    const skillsArray = profile.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      full_name: profile.full_name,
      username: profile.username.toLowerCase().trim(),
      bio: profile.bio,
      skills: skillsArray,
      is_published: profile.is_published,
    });

    if (error) {
      setStatusMsg("Error saving profile: " + error.message);
    } else {
      setStatusMsg("Profile saved successfully!");
    }
  };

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
      setEntries([data, ...entries]);
      setNewEntry({ title: "", category: "Project", description: "", evidence_url: "" });
      setStatusMsg("Proof of work added!");
    }
  };

  // Start Editing an Entry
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

  // Save Edited Entry to Supabase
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
      setEntries(entries.map((item) => (item.id === id ? data : item)));
      setEditingId(null);
      setStatusMsg("Entry updated successfully!");
    }
  };

  const handleDeleteEntry = async (id) => {
    setStatusMsg("");
    const { error } = await supabase
      .from("portfolio_entries")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setStatusMsg("Error deleting entry: " + error.message);
    } else {
      setEntries(entries.filter((item) => item.id !== id));
      if (editingId === id) setEditingId(null);
      setStatusMsg("Entry deleted.");
    }
  };

  const cleanUsername = profile.username.toLowerCase().trim();
  const publicPath = cleanUsername ? `/u/${cleanUsername}` : "";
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
      setStatusMsg("Could not copy link automatically. Please copy it manually.");
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  if (loading) return <p style={{ padding: "2rem", textAlign: "center" }}>Loading dashboard...</p>;

  return (
    <div style={{ maxWidth: "760px", margin: "40px auto", padding: "0 20px" }}>
      {/* Top Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <h2>Proof-of-Work Dashboard</h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Manage your public profile and portfolio entries
          </p>
        </div>
        <button onClick={handleLogout} className="btn-secondary" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <LogOut size={16} /> Log Out
        </button>
      </div>

      {statusMsg && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
            backgroundColor: statusMsg.startsWith("Error") ? "rgba(239,68,68,0.15)" : "rgba(16,185,129,0.15)",
            color: statusMsg.startsWith("Error") ? "#f87171" : "#34d399",
            border: "1px solid currentColor",
            fontSize: "0.9rem",
          }}
        >
          {statusMsg}
        </div>
      )}

      {/* Profile Section */}
      <div className="card-box">
        <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <UserCheck size={18} color="#818cf8" /> Public Profile Details
        </h3>
        <form onSubmit={handleProfileSave} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <input
              type="text"
              placeholder="Full Name"
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Username (e.g. mehak)"
              value={profile.username}
              onChange={(e) => setProfile({ ...profile, username: e.target.value })}
              required
            />
          </div>
          <input
            type="text"
            placeholder="Skills (comma separated, e.g. React, JavaScript, Python)"
            value={profile.skills}
            onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
          />
          <textarea
            placeholder="Short Bio"
            rows="3"
            value={profile.bio}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
          />
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem", color: "var(--text-muted)", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={profile.is_published}
              onChange={(e) => setProfile({ ...profile, is_published: e.target.checked })}
              style={{ width: "auto" }}
            />
            Publish my portfolio publicly (/u/{profile.username || "username"})
          </label>
          <button type="submit" style={{ alignSelf: "flex-start" }}>
            Save Profile
          </button>
        </form>

        {/* Share Bar */}
        {cleanUsername && (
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
                {window.location.origin}
                {publicPath}
              </strong>
              {!profile.is_published && (
                <span style={{ marginLeft: "8px", color: "#fbbf24" }}>
                  (Draft — tick Publish above to make public)
                </span>
              )}
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={handleCopyLink}
                className="btn-secondary"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "0.5rem 0.9rem" }}
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? "Copied!" : "Copy Link"}
              </button>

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
            </div>
          </div>
        )}
      </div>

      {/* Add Proof of Work Section */}
      <div className="card-box">
        <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <PlusCircle size={18} color="#818cf8" /> Add New Proof of Work
        </h3>
        <form onSubmit={handleAddEntry} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "12px" }}>
            <input
              type="text"
              placeholder="Title (e.g. E-Commerce React App)"
              value={newEntry.title}
              onChange={(e) => setNewEntry({ ...newEntry, title: e.target.value })}
              required
            />
            <select
              value={newEntry.category}
              onChange={(e) => setNewEntry({ ...newEntry, category: e.target.value })}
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
            onChange={(e) => setNewEntry({ ...newEntry, description: e.target.value })}
            required
          />
          <input
            type="url"
            placeholder="Evidence URL (GitHub repo, Live link, or Certificate — optional)"
            value={newEntry.evidence_url}
            onChange={(e) => setNewEntry({ ...newEntry, evidence_url: e.target.value })}
          />
          <button type="submit" style={{ alignSelf: "flex-start" }}>
            Publish Entry
          </button>
        </form>
      </div>

      {/* Existing Entries List with Inline Edit */}
      <h3 style={{ marginTop: "28px" }}>Your Published Entries ({entries.length})</h3>
      {entries.length === 0 ? (
        <div className="card-box" style={{ textAlign: "center", color: "var(--text-muted)" }}>
          No entries yet. Add your first proof of work above!
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {entries.map((item) => (
            <div key={item.id} className="card-box" style={{ marginBottom: 0 }}>
              {editingId === item.id ? (
                <form
                  onSubmit={(e) => handleUpdateEntry(e, item.id)}
                  style={{ display: "flex", flexDirection: "column", gap: "12px" }}
                >
                  <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "12px" }}>
                    <input
                      type="text"
                      placeholder="Title"
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      required
                    />
                    <select
                      value={editForm.category}
                      onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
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
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    required
                  />
                  <input
                    type="url"
                    placeholder="Evidence URL (optional)"
                    value={editForm.evidence_url}
                    onChange={(e) => setEditForm({ ...editForm, evidence_url: e.target.value })}
                  />
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button type="submit" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <Check size={15} /> Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={cancelEditing}
                      className="btn-secondary"
                      style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                    >
                      <X size={15} /> Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "6px" }}>
                        <strong style={{ fontSize: "1.05rem" }}>{item.title}</strong>
                        <span className="badge">{item.category}</span>
                        <span
                          className="badge"
                          style={{
                            backgroundColor: item.evidence_url ? "rgba(16,185,129,0.15)" : "rgba(161,161,170,0.15)",
                            color: item.evidence_url ? "#34d399" : "#a1a1aa",
                            borderColor: item.evidence_url ? "rgba(16,185,129,0.35)" : "rgba(161,161,170,0.3)",
                          }}
                        >
                          {item.evidence_url ? "Evidence linked" : "Self-reported"}
                        </span>
                      </div>
                      <p style={{ color: "var(--text-muted)", fontSize: "0.93rem" }}>{item.description}</p>
                    </div>

                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        className="btn-secondary"
                        style={{ padding: "6px 10px", display: "flex", alignItems: "center", gap: "4px" }}
                        title="Edit entry"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(item.id)}
                        className="btn-danger"
                        style={{ padding: "6px 10px", display: "flex", alignItems: "center", gap: "4px" }}
                        title="Delete entry"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {item.evidence_url && (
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
