
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Crown,
  Landmark,
  ShieldCheck,
  Megaphone,
  CalendarDays,
  HeartHandshake,
  BookOpen,
  FolderOpen,
  BarChart3,
  ScrollText,
  Settings,
  Menu,
  X,
  LogOut,
  RefreshCw,
  Bell,
  ChevronRight
} from "lucide-react";
import { supabase } from "./lib/supabase";
import MembershipModules from "./MembershipModules";
import ManagementModules from "./ManagementModules";
import "./Admin.css";

const NAVIGATION = [
  {
    title: "MAIN MENU",
    items: [
      {
        id: "overview",
        label: "Dashboard Overview",
        icon: LayoutDashboard
      },
      {
        id: "members",
        label: "Members",
        icon: Users
      },
      {
        id: "applications",
        label: "Applications",
        icon: ClipboardList
      }
    ]
  },
  {
    title: "LEADERSHIP",
    items: [
      {
        id: "executive",
        label: "Executive Council",
        icon: Crown
      },
      {
        id: "senate",
        label: "Senate Council",
        icon: Landmark
      },
      {
        id: "permissions",
        label: "Permissions",
        icon: ShieldCheck
      }
    ]
  },
  {
    title: "ASSOCIATION MANAGEMENT",
    items: [
      {
        id: "announcements",
        label: "News & Announcements",
        icon: Megaphone
      },
      {
        id: "events",
        label: "Events",
        icon: CalendarDays
      },
      {
        id: "welfare",
        label: "Welfare",
        icon: HeartHandshake
      },
      {
        id: "academic_resources",
        label: "Academic Resources",
        icon: BookOpen
      },
      {
        id: "association_documents",
        label: "Documents",
        icon: FolderOpen
      }
    ]
  },
  {
    title: "SYSTEM",
    items: [
      {
        id: "reports",
        label: "Reports",
        icon: BarChart3
      },
      {
        id: "audit",
        label: "Audit Logs",
        icon: ScrollText
      },
      {
        id: "settings",
        label: "System Settings",
        icon: Settings
      }
    ]
  }
];

const MODULE_TITLES = {
  overview: "Dashboard Overview",
  members: "Members",
  applications: "Membership Applications",
  executive: "Executive Council",
  senate: "Senate Council",
  permissions: "Permissions",
  announcements: "News & Announcements",
  events: "Events",
  welfare: "Welfare",
  academic_resources: "Academic Resources",
  association_documents: "Association Documents",
  reports: "Reports",
  audit: "Audit Logs",
  settings: "System Settings"
};

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <article className="admin-stat-card">
      <div className="admin-stat-top">
        <span>{title}</span>
        <div className="admin-stat-icon">
          <Icon size={19} />
        </div>
      </div>
      <strong>{value}</strong>
      <small>{description}</small>
    </article>
  );
}

export default function Admin({ adminProfile, onLogout }) {
  const [activeModule, setActiveModule] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [stats, setStats] = useState({
    members: 0,
    pending: 0,
    approved: 0,
    leaders: 0
  });
  const [recentApplications, setRecentApplications] = useState([]);

  const adminName =
    adminProfile?.full_name ||
    adminProfile?.email ||
    "Super Administrator";

  const loadDashboard = async () => {
    setLoading(true);
    setDashboardError("");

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
            "id,full_name,matric_number,department,status,created_at"
          )
          .order("created_at", { ascending: false })
          .limit(6)
      ]);

      const failed = [
        membersResult,
        pendingResult,
        approvedResult,
        leadershipResult,
        recentResult
      ].find((result) => result.error);

      if (failed) throw failed.error;

      setStats({
        members: membersResult.count || 0,
        pending: pendingResult.count || 0,
        approved: approvedResult.count || 0,
        leaders: leadershipResult.count || 0
      });

      setRecentApplications(recentResult.data || []);
    } catch (error) {
      setDashboardError(
        error.message ||
          "Some dashboard information could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeModule === "overview") {
      loadDashboard();
    }
  }, [activeModule]);

  const selectModule = (module) => {
    setActiveModule(module);
    setSidebarOpen(false);
  };

  const logout = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to sign out?"
    );

    if (!confirmed) return;

    await onLogout?.();
  };

  const renderContent = () => {
    if (activeModule === "overview") {
      return (
        <div className="admin-overview">
          <div className="admin-welcome">
            <div>
              <span className="admin-eyebrow">
                ADMINISTRATION CENTRE
              </span>
              <h2>Welcome back, {adminName}</h2>
              <p>
                Monitor membership, leadership and association
                activities from one central workspace.
              </p>
            </div>

            <button
              className="admin-refresh"
              onClick={loadDashboard}
              disabled={loading}
            >
              <RefreshCw size={15} />
              Refresh Data
            </button>
          </div>

          {dashboardError && (
            <div className="admin-error">
              {dashboardError}
            </div>
          )}

          <div className="admin-stats-grid">
            <StatCard
              title="Active Members"
              value={loading ? "..." : stats.members}
              icon={Users}
              description="Approved and active profiles"
            />

            <StatCard
              title="Pending Applications"
              value={loading ? "..." : stats.pending}
              icon={ClipboardList}
              description="Awaiting administrative review"
            />

            <StatCard
              title="Approved Applications"
              value={loading ? "..." : stats.approved}
              icon={ShieldCheck}
              description="Successfully approved applications"
            />

            <StatCard
              title="Active Leaders"
              value={loading ? "..." : stats.leaders}
              icon={Crown}
              description="Current leadership appointments"
            />
          </div>

          <div className="admin-overview-grid">
            <section className="admin-card admin-recent">
              <div className="admin-card-heading">
                <div>
                  <h3>Recent Applications</h3>
                  <p>Latest membership application activity</p>
                </div>

                <button
                  onClick={() => selectModule("applications")}
                >
                  View All
                  <ChevronRight size={15} />
                </button>
              </div>

              {loading ? (
                <div className="admin-empty">
                  Loading applications...
                </div>
              ) : recentApplications.length === 0 ? (
                <div className="admin-empty">
                  <ClipboardList size={28} />
                  <strong>No applications yet</strong>
                  <span>
                    New membership applications will appear here.
                  </span>
                </div>
              ) : (
                <div className="admin-recent-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Applicant</th>
                        <th>Matric Number</th>
                        <th>Department</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentApplications.map((item) => (
                        <tr key={item.id}>
                          <td>{item.full_name}</td>
                          <td>{item.matric_number || "—"}</td>
                          <td>{item.department || "—"}</td>
                          <td>
                            <span
                              className={`admin-status ${item.status}`}
                            >
                              {String(item.status || "")
                                .replaceAll("_", " ")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="admin-card admin-quick">
              <h3>Quick Access</h3>
              <p>Frequently used administration modules</p>

              {[
                {
                  id: "applications",
                  label: "Review Applications",
                  icon: ClipboardList
                },
                {
                  id: "members",
                  label: "Manage Members",
                  icon: Users
                },
                {
                  id: "executive",
                  label: "Executive Council",
                  icon: Crown
                },
                {
                  id: "announcements",
                  label: "Publish Announcement",
                  icon: Megaphone
                },
                {
                  id: "events",
                  label: "Manage Events",
                  icon: CalendarDays
                }
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    className="admin-quick-link"
                    key={item.id}
                    onClick={() => selectModule(item.id)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    <ChevronRight size={15} />
                  </button>
                );
              })}
            </section>
          </div>

          <div className="admin-system-strip">
            <div>
              <span className="admin-online-dot" />
              <div>
                <strong>Administration Workspace</strong>
                <small>
                  Connected to the NAKSS KWCOED database
                </small>
              </div>
            </div>

            <span className="admin-system-label">
              SECURE ADMIN ACCESS
            </span>
          </div>
        </div>
      );
    }

    if (
      activeModule === "members" ||
      activeModule === "applications"
    ) {
      return <MembershipModules module={activeModule} />;
    }

    return (
      <ManagementModules module={activeModule} />
    );
  };

  return (
    <div className="admin-layout">
      {sidebarOpen && (
        <button
          className="admin-mobile-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`admin-sidebar ${
          sidebarOpen ? "open" : ""
        }`}
      >
        <div className="admin-brand">
          <div className="admin-brand-mark">N</div>
          <div>
            <strong>NAKSS KWCOED</strong>
            <span>MANAGEMENT SYSTEM</span>
          </div>

          <button
            className="admin-close-sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={19} />
          </button>
        </div>

        <div className="admin-sidebar-profile">
          <div className="admin-avatar">
            {adminName.charAt(0).toUpperCase()}
          </div>

          <div>
            <strong>{adminName}</strong>
            <span>Super Administrator</span>
          </div>
        </div>

        <nav className="admin-navigation">
          {NAVIGATION.map((group) => (
            <div className="admin-nav-group" key={group.title}>
              <span className="admin-nav-heading">
                {group.title}
              </span>

              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;

                return (
                  <button
                    key={item.id}
                    className={`admin-nav-item ${
                      active ? "active" : ""
                    }`}
                    onClick={() => selectModule(item.id)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {active && (
                      <span className="admin-nav-active-mark" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-motto">
            <span>OUR MOTTO</span>
            <strong>Unity and Strength for Nationalism.</strong>
          </div>

          <button
            className="admin-logout"
            onClick={logout}
          >
            <LogOut size={17} />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              className="admin-menu-button"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={21} />
            </button>

            <div>
              <span>NAKSS KWCOED</span>
              <h1>
                {MODULE_TITLES[activeModule] ||
                  "Administration"}
              </h1>
            </div>
          </div>

          <div className="admin-topbar-right">
            <div className="admin-topbar-bell">
              <Bell size={18} />
            </div>

            <div className="admin-topbar-user">
              <div className="admin-avatar small">
                {adminName.charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>{adminName}</strong>
                <span>Super Administrator</span>
              </div>
            </div>
          </div>
        </header>

        <div className="admin-content">
          {renderContent()}
        </div>

        <footer className="admin-footer">
          <span>
            NAKSS KWCOED Management System
          </span>
          <span>
            Unity and Strength for Nationalism.
          </span>
        </footer>
      </main>
    </div>
  );
}
