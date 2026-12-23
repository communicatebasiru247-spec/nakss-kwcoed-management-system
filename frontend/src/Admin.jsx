
import { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard, Users, ClipboardList, Crown, Landmark,
  ShieldCheck, Megaphone, CalendarDays, HeartHandshake,
  BookOpen, FolderOpen, BarChart3, ScrollText, Settings,
  Menu, X, Bell, RefreshCw, LogOut, ChevronRight,
  Clock3, CheckCircle2, AlertCircle, UserCheck, Activity
} from "lucide-react";

import { supabase } from "./lib/supabase";
import MembershipModules from "./MembershipModules";
import "./Admin.css";

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      { id: "overview", label: "Dashboard Overview", icon: LayoutDashboard }
    ]
  },
  {
    title: "MEMBERSHIP",
    items: [
      { id: "members", label: "Members", icon: Users },
      { id: "applications", label: "Applications", icon: ClipboardList }
    ]
  },
  {
    title: "LEADERSHIP",
    items: [
      { id: "executive", label: "Executive Council", icon: Crown },
      { id: "senate", label: "Senate Council", icon: Landmark },
      { id: "permissions", label: "Permissions", icon: ShieldCheck }
    ]
  },
  {
    title: "ACTIVITIES & CONTENT",
    items: [
      { id: "announcements", label: "News & Announcements", icon: Megaphone },
      { id: "events", label: "Events", icon: CalendarDays },
      { id: "welfare", label: "Welfare", icon: HeartHandshake },
      { id: "resources", label: "Academic Resources", icon: BookOpen },
      { id: "documents", label: "Documents", icon: FolderOpen }
    ]
  },
  {
    title: "SYSTEM",
    items: [
      { id: "reports", label: "Reports", icon: BarChart3 },
      { id: "audit", label: "Audit Logs", icon: ScrollText },
      { id: "settings", label: "System Settings", icon: Settings }
    ]
  }
];

const moduleInfo = {
  members: [
    "Members Management",
    "View and manage registered NAKSS members.",
    Users
  ],
  applications: [
    "Membership Applications",
    "Review and manage membership applications.",
    ClipboardList
  ],
  executive: [
    "Executive Council",
    "Manage executive positions and appointments.",
    Crown
  ],
  senate: [
    "Senate Council",
    "Manage senate positions and appointments.",
    Landmark
  ],
  permissions: [
    "Permissions Management",
    "Control access and responsibilities across the portal.",
    ShieldCheck
  ],
  announcements: [
    "News & Announcements",
    "Publish and manage association updates.",
    Megaphone
  ],
  events: [
    "Events Management",
    "Organise and manage association events.",
    CalendarDays
  ],
  welfare: [
    "Welfare Management",
    "Review and coordinate member welfare requests.",
    HeartHandshake
  ],
  resources: [
    "Academic Resources",
    "Manage learning materials and academic support.",
    BookOpen
  ],
  documents: [
    "Association Documents",
    "Organise official documents and records.",
    FolderOpen
  ],
  reports: [
    "Reports & Analytics",
    "Review membership and association activity reports.",
    BarChart3
  ],
  audit: [
    "Audit Logs",
    "Review recorded administrative activities.",
    ScrollText
  ],
  settings: [
    "System Settings",
    "Manage system configuration and administration.",
    Settings
  ]
};

function StatCard({ icon: Icon, label, value, note, tone }) {
  return (
    <article className={`admin-stat-card ${tone}`}>
      <div className="admin-stat-top">
        <span>{label}</span>
        <div className="admin-stat-icon">
          <Icon size={20} />
        </div>
      </div>

      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function Admin({ adminProfile, onLogout }) {
  const [activeModule, setActiveModule] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [stats, setStats] = useState({
    members: 0,
    pending: 0,
    approved: 0,
    leadership: 0
  });

  const [recentApplications, setRecentApplications] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    setErrorMessage("");

    try {
      const [
        membersResult,
        pendingResult,
        approvedResult,
        leadershipResult,
        recentResult
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("account_status", "active"),

        supabase
          .from("membership_applications")
          .select("id", { count: "exact", head: true })
          .in("status", ["pending", "under_review"]),

        supabase
          .from("membership_applications")
          .select("id", { count: "exact", head: true })
          .eq("status", "approved"),

        supabase
          .from("leadership_assignments")
          .select("id", { count: "exact", head: true })
          .eq("appointment_status", "active"),

        supabase
          .from("membership_applications")
          .select(
            "id, full_name, matric_number, department, status, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(5)
      ]);

      const errors = [
        membersResult.error,
        pendingResult.error,
        approvedResult.error,
        leadershipResult.error,
        recentResult.error
      ].filter(Boolean);

      if (errors.length) {
        throw errors[0];
      }

      setStats({
        members: membersResult.count || 0,
        pending: pendingResult.count || 0,
        approved: approvedResult.count || 0,
        leadership: leadershipResult.count || 0
      });

      setRecentApplications(recentResult.data || []);

    } catch (error) {
      console.error("Admin dashboard loading error:", error);

      setErrorMessage(
        "Some dashboard information could not be loaded. Check database access and try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const refreshDashboard = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const selectModule = (id) => {
    setActiveModule(id);
    setSidebarOpen(false);
  };

  const formattedDate = (value) => {
    if (!value) return "—";

    return new Date(value).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const displayName =
    adminProfile?.full_name ||
    adminProfile?.email ||
    "Super Administrator";

  const statusClass = (status) => {
    if (status === "approved") return "approved";
    if (status === "rejected") return "rejected";
    if (status === "under_review") return "review";
    if (status === "requires_correction") return "correction";
    return "pending";
  };

  const pageTitle =
    activeModule === "overview"
      ? "Dashboard Overview"
      : moduleInfo[activeModule]?.[0] || "Administration";

  return (
    <div className="admin-layout">

      {sidebarOpen && (
        <button
          className="admin-sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`admin-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="admin-brand">
          <div className="admin-brand-mark">N</div>

          <div>
            <h2>
              NAKSS <span>KWCOED</span>
            </h2>
            <small>MANAGEMENT SYSTEM</small>
          </div>

          <button
            className="admin-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-sidebar-profile">
          <div className="admin-avatar">
            {displayName.trim().charAt(0).toUpperCase()}
          </div>

          <div className="admin-profile-details">
            <strong>{displayName}</strong>
            <span>
              <span className="admin-online-dot" />
              Super Admin
            </span>
          </div>
        </div>

        <nav className="admin-navigation">
          {navigation.map((group) => (
            <div className="admin-nav-group" key={group.title}>
              <p className="admin-nav-heading">{group.title}</p>

              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    className={`admin-nav-item ${
                      activeModule === item.id ? "active" : ""
                    }`}
                    onClick={() => selectModule(item.id)}
                  >
                    <Icon size={18} strokeWidth={1.9} />

                    <span>{item.label}</span>

                    {activeModule === item.id && (
                      <ChevronRight size={16} />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-security-note">
            <ShieldCheck size={19} />

            <div>
              <strong>Secure workspace</strong>
              <span>Administrator access</span>
            </div>
          </div>

          <button className="admin-logout" onClick={onLogout}>
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="admin-main">

        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              className="admin-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>

            <div>
              <span className="admin-breadcrumb">
                NAKSS KWCOED / ADMINISTRATION
              </span>

              <h1>{pageTitle}</h1>
            </div>
          </div>

          <div className="admin-topbar-actions">
            <span className="admin-date">
              <Clock3 size={15} />

              {new Date().toLocaleDateString("en-NG", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric"
              })}
            </span>

            <button
              className={`admin-refresh-button ${
                refreshing ? "spinning" : ""
              }`}
              onClick={refreshDashboard}
              disabled={refreshing}
              aria-label="Refresh dashboard"
              title="Refresh dashboard"
            >
              <RefreshCw size={18} />
            </button>

            <div className="admin-topbar-avatar">
              {displayName.trim().charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="admin-content">

          {/* DASHBOARD OVERVIEW */}

          {activeModule === "overview" && (
            <>
              <section className="admin-welcome">
                <div>
                  <span className="admin-eyebrow">
                    ADMINISTRATIVE CONTROL CENTRE
                  </span>

                  <h2>
                    Welcome back, {displayName.split(" ")[0]}.
                  </h2>

                  <p>
                    Here is an overview of your association's management
                    activities.
                  </p>
                </div>

                <div className="admin-welcome-emblem">
                  <ShieldCheck size={36} />
                  <span>SUPER ADMIN</span>
                </div>
              </section>

              {errorMessage && (
                <div className="admin-error-message">
                  <AlertCircle size={18} />
                  <span>{errorMessage}</span>

                  <button onClick={refreshDashboard}>
                    Retry
                  </button>
                </div>
              )}

              <section className="admin-section-heading">
                <div>
                  <h3>Association Overview</h3>
                  <p>Membership and leadership at a glance</p>
                </div>

                <span className="admin-live-label">
                  <span />
                  LIVE DATA
                </span>
              </section>

              <section className="admin-stats-grid">
                <StatCard
                  icon={Users}
                  label="Active Members"
                  value={loading ? "—" : stats.members}
                  note="Approved and active accounts"
                  tone="blue"
                />

                <StatCard
                  icon={ClipboardList}
                  label="Pending Applications"
                  value={loading ? "—" : stats.pending}
                  note="Awaiting administrative review"
                  tone="cyan"
                />

                <StatCard
                  icon={UserCheck}
                  label="Approved Applications"
                  value={loading ? "—" : stats.approved}
                  note="Successfully approved applications"
                  tone="green"
                />

                <StatCard
                  icon={Crown}
                  label="Active Leaders"
                  value={loading ? "—" : stats.leadership}
                  note="Current leadership appointments"
                  tone="gold"
                />
              </section>

              <section className="admin-overview-grid">

                <article className="admin-panel admin-applications-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <h3>Recent Applications</h3>
                      <p>Latest membership submissions</p>
                    </div>

                    <button
                      onClick={() => selectModule("applications")}
                    >
                      View all <ChevronRight size={15} />
                    </button>
                  </div>

                  {loading ? (
                    <div className="admin-empty-state">
                      <RefreshCw
                        className="admin-loading-icon"
                        size={22}
                      />
                      <span>Loading applications...</span>
                    </div>
                  ) : recentApplications.length === 0 ? (
                    <div className="admin-empty-state">
                      <ClipboardList size={27} />
                      <strong>No applications yet</strong>
                      <span>
                        New membership applications will appear here.
                      </span>
                    </div>
                  ) : (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Applicant</th>
                            <th>Department</th>
                            <th>Date</th>
                            <th>Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {recentApplications.map((application) => (
                            <tr key={application.id}>
                              <td>
                                <strong>
                                  {application.full_name}
                                </strong>

                                <small>
                                  {application.matric_number}
                                </small>
                              </td>

                              <td>
                                {application.department || "—"}
                              </td>

                              <td>
                                {formattedDate(application.created_at)}
                              </td>

                              <td>
                                <span
                                  className={`admin-status ${
                                    statusClass(application.status)
                                  }`}
                                >
                                  {application.status?.replaceAll(
                                    "_",
                                    " "
                                  ) || "Pending"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </article>

                <article className="admin-panel admin-quick-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <h3>Quick Access</h3>
                      <p>Frequently used modules</p>
                    </div>
                  </div>

                  <div className="admin-quick-links">
                    {[
                      {
                        id: "applications",
                        label: "Review applications",
                        icon: ClipboardList
                      },
                      {
                        id: "members",
                        label: "Manage members",
                        icon: Users
                      },
                      {
                        id: "executive",
                        label: "Leadership appointments",
                        icon: Crown
                      },
                      {
                        id: "announcements",
                        label: "Publish announcement",
                        icon: Megaphone
                      }
                    ].map((item) => {
                      const Icon = item.icon;

                      return (
                        <button
                          key={item.id}
                          onClick={() => selectModule(item.id)}
                        >
                          <span>
                            <Icon size={18} />
                          </span>

                          <strong>{item.label}</strong>
                          <ChevronRight size={16} />
                        </button>
                      );
                    })}
                  </div>
                </article>
              </section>

              <section className="admin-bottom-grid">

                <article className="admin-panel admin-status-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <h3>System Status</h3>
                      <p>Administrative workspace</p>
                    </div>

                    <span className="admin-system-healthy">
                      <span />
                      READY
                    </span>
                  </div>

                  <div className="admin-system-row">
                    <span>
                      <Activity size={17} />
                      Management portal
                    </span>
                    <strong>Active</strong>
                  </div>

                  <div className="admin-system-row">
                    <span>
                      <ShieldCheck size={17} />
                      Access control
                    </span>
                    <strong>Protected</strong>
                  </div>

                  <div className="admin-system-row">
                    <span>
                      <Users size={17} />
                      Leadership assignments
                    </span>
                    <strong>{stats.leadership} active</strong>
                  </div>
                </article>

                <article className="admin-panel admin-notice-panel">
                  <div className="admin-notice-icon">
                    <Bell size={21} />
                  </div>

                  <div>
                    <h3>Administrative Notice</h3>
                    <p>
                      Leadership positions are available for appointment.
                      Assigned officers and permissions can be configured
                      when eligible accounts are available.
                    </p>
                  </div>
                </article>
              </section>
            </>
          )}

          {/* MEMBERS AND APPLICATIONS */}

          {(activeModule === "members" ||
            activeModule === "applications") && (
            <MembershipModules module={activeModule} />
          )}

          {/* OTHER MODULES — TO BE BUILT */}

          {activeModule !== "overview" &&
            activeModule !== "members" &&
            activeModule !== "applications" && (
              <section className="admin-module-placeholder">
                {(() => {
                  const info = moduleInfo[activeModule];
                  const Icon = info[2];

                  return (
                    <>
                      <div className="admin-module-icon">
                        <Icon size={32} />
                      </div>

                      <span className="admin-eyebrow">
                        MANAGEMENT MODULE
                      </span>

                      <h2>{info[0]}</h2>
                      <p>{info[1]}</p>

                      <div className="admin-module-coming">
                        <CheckCircle2 size={17} />
                        Module navigation is ready
                      </div>

                      <p className="admin-module-note">
                        This module will be developed before the
                        database integration stage.
                      </p>
                    </>
                  );
                })()}
              </section>
            )}

          <footer className="admin-footer">
            <span>
              © {new Date().getFullYear()} NAKSS KWCOED Ilorin Chapter
            </span>

            <span>
              Unity and Strength for Nationalism.
            </span>
          </footer>

        </div>
      </main>
    </div>
  );
}

export default Admin;
