import { useEffect, useState } from "react";
import {
  Crown,
  Landmark,
  ShieldCheck,
  BookOpen,
  RefreshCw,
  LogOut,
  User,
  CalendarDays,
  Lock
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./LeadershipPortal.css";

const MODULE_LABELS = {
  members: "Members",
  applications: "Membership Applications",
  executive: "Executive Council",
  senate: "Senate Council",
  announcements: "News & Announcements",
  events: "Events",
  welfare: "Welfare",
  academic_resources: "Academic Resources",
  association_documents: "Association Documents",
  reports: "Reports"
};

const ACTIONS = [
  ["can_read", "Read"],
  ["can_create", "Create"],
  ["can_update", "Update"],
  ["can_delete", "Delete"]
];

export default function LeadershipPortal({
  member,
  assignments = [],
  onLogout
}) {
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const name = member?.full_name || member?.email || "Leadership Officer";

  const loadPermissions = async () => {
    if (!member?.id) {
      setError("Your account information could not be verified.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: permissionError } = await supabase
        .from("executive_permissions")
        .select("id,user_id,module_name,can_read,can_create,can_update,can_delete")
        .eq("user_id", member.id)
        .order("module_name");

      if (permissionError) throw permissionError;

      setPermissions(data || []);
    } catch (err) {
      setError(err.message || "Unable to load your permissions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPermissions();
  }, [member?.id]);

  const getPosition = assignment => {
    const position = assignment.leadership_positions;
    return Array.isArray(position) ? position[0] : position;
  };

  const logout = async () => {
    if (!window.confirm("Are you sure you want to sign out?")) return;
    await onLogout?.();
  };

  return (
    <div className="leadership-layout">
      <header className="leadership-header">
        <div className="leadership-brand">
          <div className="leadership-brand-icon">
            <ShieldCheck size={25} />
          </div>
          <div>
            <strong>NAKSS KWCOED</strong>
            <span>LEADERSHIP PORTAL</span>
          </div>
        </div>

        <button className="leadership-logout" onClick={logout}>
          <LogOut size={17} />
          Sign Out
        </button>
      </header>

      <main className="leadership-main">
        <section className="leadership-welcome">
          <span className="leadership-eyebrow">
            OFFICER WORKSPACE
          </span>
          <h1>Welcome, {name}</h1>
          <p>
            Your official leadership workspace for NAKSS KWCOED
            Ilorin Chapter.
          </p>
        </section>

        <section className="leadership-section">
          <div className="leadership-section-heading">
            <div>
              <span>YOUR APPOINTMENT</span>
              <h2>Leadership Identity</h2>
            </div>
            <Crown size={23} />
          </div>

          <div className="leadership-appointments">
            {assignments.map(assignment => {
              const position = getPosition(assignment);
              const council = position?.council || "Leadership";

              return (
                <article
                  className="leadership-appointment"
                  key={assignment.id}
                >
                  <div className="leadership-appointment-icon">
                    {council === "senate"
                      ? <Landmark size={23} />
                      : <Crown size={23} />}
                  </div>

                  <div className="leadership-appointment-info">
                    <span>{council.toUpperCase()} COUNCIL</span>
                    <h3>{position?.position_name || "Leadership Officer"}</h3>
                    <p>
                      <CalendarDays size={14} />
                      {assignment.academic_session || "Current session"}
                    </p>
                  </div>

                  <span className="leadership-active">
                    ACTIVE
                  </span>
                </article>
              );
            })}
          </div>
        </section>

        <section className="leadership-section">
          <div className="leadership-section-heading">
            <div>
              <span>ACCESS CONTROL</span>
              <h2>Your Module Permissions</h2>
            </div>
            <ShieldCheck size={23} />
          </div>

          <div className="leadership-refresh-row">
            <p>
              Your access is determined by permissions assigned
              by the association administrator.
            </p>

            <button
              onClick={loadPermissions}
              disabled={loading}
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          {error && (
            <div className="leadership-error">{error}</div>
          )}

          {loading ? (
            <div className="leadership-empty">
              Loading your permissions...
            </div>
          ) : permissions.length === 0 ? (
            <div className="leadership-empty">
              <Lock size={27} />
              <strong>No module permissions assigned yet</strong>
              <span>
                Please contact the administrator to receive
                access to your official responsibilities.
              </span>
            </div>
          ) : (
            <div className="leadership-permissions">
              {permissions.map(permission => (
                <article
                  className="leadership-permission-card"
                  key={permission.id}
                >
                  <div className="leadership-permission-title">
                    <BookOpen size={19} />
                    <h3>
                      {MODULE_LABELS[permission.module_name] ||
                        permission.module_name.replaceAll("_", " ")}
                    </h3>
                  </div>

                  <div className="leadership-action-list">
                    {ACTIONS.map(([field, label]) => (
                      <span
                        key={field}
                        className={permission[field] ? "allowed" : "denied"}
                      >
                        {permission[field] ? "✓" : "—"} {label}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="leadership-notice">
          <User size={19} />
          <p>
            Your appointment and permissions are managed centrally.
            Access is available only while your leadership appointment
            remains active.
          </p>
        </section>
      </main>

      <footer className="leadership-footer">
        NAKSS KWCOED Management System
        <span>Unity and Strength for Nationalism.</span>
      </footer>
    </div>
  );
}
