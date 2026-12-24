import { useEffect, useMemo, useState } from "react";
import {
  Activity, Bell, BookOpen, CalendarDays, CheckCircle2,
  ChevronRight, Crown, FileText, FolderOpen, GraduationCap,
  HeartHandshake, Home, Landmark, Lock, LogOut, Menu,
  Megaphone, RefreshCw, ShieldCheck, User, Users, X,
  ClipboardList, BarChart3, BriefcaseBusiness, Printer
} from "lucide-react";
import { supabase } from "./lib/supabase";
import nakssLogo from "./assets/nakss-logo.jpg";
import kwcoedLogo from "./assets/kwcoed-logo.jpg";
import "./LeadershipPortal.css";

const MODULES = {
  members: {
    label: "Members",
    description: "Access association membership records.",
    icon: Users
  },
  applications: {
    label: "Membership Applications",
    description: "Access membership application records.",
    icon: ClipboardList
  },
  executive: {
    label: "Executive Council",
    description: "Access Executive Council information.",
    icon: Crown
  },
  senate: {
    label: "Senate Council",
    description: "Access Senate Council information.",
    icon: Landmark
  },
  announcements: {
    label: "News & Announcements",
    description: "Association news and official announcements.",
    icon: Megaphone
  },
  events: {
    label: "Events & Programmes",
    description: "Association meetings, programmes and events.",
    icon: CalendarDays
  },
  welfare: {
    label: "Welfare",
    description: "Member welfare and support activities.",
    icon: HeartHandshake
  },
  academic_resources: {
    label: "Academic Resources",
    description: "Academic materials and learning resources.",
    icon: BookOpen
  },
  association_documents: {
    label: "Association Documents",
    description: "Official association documents.",
    icon: FolderOpen
  },
  reports: {
    label: "Reports",
    description: "Authorized association reports.",
    icon: BarChart3
  }
};

const RESPONSIBILITIES = {
  "President": [
    "Provide leadership and strategic direction.",
    "Coordinate Executive Council activities.",
    "Represent the association in official engagements.",
    "Monitor the implementation of approved decisions."
  ],
  "Vice President (Admin)": [
    "Support the President in administrative duties.",
    "Coordinate administrative activities.",
    "Monitor administrative implementation and records.",
    "Act on behalf of the President when authorized."
  ],
  "Vice President (Special)": [
    "Support special programmes and assignments.",
    "Coordinate special projects approved by the association.",
    "Assist with interdepartmental and institutional engagements."
  ],
  "General Secretary": [
    "Maintain official association correspondence.",
    "Prepare and preserve meeting minutes.",
    "Maintain official records and resolutions.",
    "Coordinate administrative documentation."
  ],
  "Assistant General Secretary": [
    "Assist the General Secretary.",
    "Support meeting documentation and record keeping.",
    "Perform delegated secretarial responsibilities."
  ],
  "Treasurer 1": [
    "Maintain assigned association financial records.",
    "Support financial accountability and documentation.",
    "Prepare authorized financial reports."
  ],
  "Treasurer 2": [
    "Assist with treasury record keeping.",
    "Support financial documentation and reconciliation.",
    "Perform delegated treasury responsibilities."
  ],
  "Financial Secretary 1": [
    "Maintain assigned financial records.",
    "Prepare financial documentation and reports.",
    "Support proper record keeping and accountability."
  ],
  "Financial Secretary 2": [
    "Assist the Financial Secretary.",
    "Support documentation and record reconciliation.",
    "Perform delegated financial secretarial duties."
  ],
  "PRO 1": [
    "Coordinate official publicity and communication.",
    "Prepare approved public announcements.",
    "Share verified association information."
  ],
  "PRO 2": [
    "Assist with publicity and communication.",
    "Support media and information dissemination.",
    "Perform delegated public relations duties."
  ],
  "Welfare Director": [
    "Coordinate member welfare activities.",
    "Receive and process authorized welfare matters.",
    "Monitor welfare initiatives and member support."
  ],
  "Sports Director": [
    "Coordinate association sporting activities.",
    "Organize approved sporting programmes.",
    "Promote participation and sports development."
  ],
  "Social Directress": [
    "Coordinate approved social activities.",
    "Support association social programmes.",
    "Promote member participation and unity."
  ],
  "Senate President": [
    "Preside over Senate Council proceedings.",
    "Coordinate legislative and oversight activities.",
    "Ensure proper consideration of Senate matters.",
    "Communicate approved Senate resolutions."
  ],
  "Deputy Senate President": [
    "Assist the Senate President.",
    "Perform delegated Senate leadership duties.",
    "Preside when duly authorized."
  ],
  "Clerk": [
    "Maintain Senate records and proceedings.",
    "Document resolutions and official decisions.",
    "Coordinate Senate correspondence."
  ],
  "Chief Whip": [
    "Support order and discipline during Senate proceedings.",
    "Coordinate assigned Senate attendance and procedural duties.",
    "Assist with implementation of Senate procedures."
  ]
};

const ACTIONS = [
  ["can_read", "Read"],
  ["can_create", "Create"],
  ["can_update", "Update"],
  ["can_delete", "Delete"]
];

function getPosition(assignment) {
  const value = assignment?.leadership_positions;
  return Array.isArray(value) ? value[0] : value;
}

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join("") || "NA";
}

function formatDate(value) {
  if (!value) return "Recently";
  return new Date(value).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export default function LeadershipPortal({
  member,
  assignments = [],
  onLogout
}) {
  const [permissions, setPermissions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notificationLoading, setNotificationLoading] = useState(true);
  const [passportUrl, setPassportUrl] = useState("");
  const [error, setError] = useState("");
  const [activePage, setActivePage] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const name = member?.full_name || member?.email || "Leadership Officer";

  const activeAssignments = assignments.filter(
    item => item.appointment_status === "active"
  );

  const primaryPosition = getPosition(activeAssignments[0]);
  const positionName = primaryPosition?.position_name || "Leadership Officer";

  const councilName = primaryPosition?.council === "senate"
    ? "Senate Council"
    : "Executive Council";

  const unreadCount = notifications.filter(item => !item.is_read).length;

  const readablePermissions = useMemo(
    () => permissions.filter(item =>
      item.can_read || item.can_create || item.can_update || item.can_delete
    ),
    [permissions]
  );

  const loadPermissions = async () => {
    if (!member?.id) {
      setError("Your account could not be verified.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: requestError } = await supabase
        .from("executive_permissions")
        .select("id,user_id,module_name,can_read,can_create,can_update,can_delete")
        .eq("user_id", member.id)
        .order("module_name");

      if (requestError) throw requestError;
      setPermissions(data || []);
    } catch (err) {
      setError(err.message || "Unable to load permissions.");
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async () => {
    if (!member?.id) {
      setNotificationLoading(false);
      return;
    }

    setNotificationLoading(true);

    try {
      const { data, error: requestError } = await supabase
        .from("notifications")
        .select("id,user_id,title,message,notification_type,is_read,created_at")
        .eq("user_id", member.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (requestError) throw requestError;
      setNotifications(data || []);
    } catch (err) {
      console.error("Notification loading:", err.message);
    } finally {
      setNotificationLoading(false);
    }
  };

  const refreshPortal = async () => {
    await Promise.all([loadPermissions(), loadNotifications()]);
  };

  useEffect(() => {
    refreshPortal();
  }, [member?.id]);

  // Load the officer's actual passport from the private storage bucket.
  useEffect(() => {
    let mounted = true;

    async function loadOfficerPassport() {
      setPassportUrl("");

      if (!member?.passport_url) return;

      const passportPath = member.passport_url;

      if (
        passportPath.startsWith("https://") ||
        passportPath.startsWith("http://")
      ) {
        if (mounted) setPassportUrl(passportPath);
        return;
      }

      const { data, error: passportError } = await supabase.storage
        .from("member-passports")
        .createSignedUrl(passportPath, 3600);

      if (!mounted) return;

      if (passportError) {
        console.error("Officer passport loading error:", passportError);
        return;
      }

      setPassportUrl(data?.signedUrl || "");
    }

    loadOfficerPassport();

    return () => {
      mounted = false;
    };
  }, [member?.passport_url]);

  const navigate = page => {
    setActivePage(page);
    setSidebarOpen(false);
    setShowNotifications(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const markNotificationRead = async notification => {
    if (notification.is_read) return;

    const { data: updated, error: updateError } = await supabase.rpc(
      "mark_notification_read",
      { p_notification_id: notification.id }
    );

    if (updateError || updated !== true) {
      console.error("Notification update error:", updateError);
      setError(
        updateError?.message || "Unable to update notification status."
      );
      return;
    }

    setNotifications(current =>
      current.map(item =>
        item.id === notification.id
          ? { ...item, is_read: true }
          : item
      )
    );
  };

  const logout = async () => {
    if (!window.confirm("Are you sure you want to sign out?")) return;
    await onLogout?.();
  };

  const permissionFor = moduleName =>
    permissions.find(item => item.module_name === moduleName);

  const hasAccess = moduleName => {
    const item = permissionFor(moduleName);
    return Boolean(
      item &&
      (item.can_read || item.can_create || item.can_update || item.can_delete)
    );
  };

  const accessibleModules = Object.entries(MODULES).filter(
    ([key]) => hasAccess(key)
  );

  const navItems = [
    { label: "Overview", icon: Home },
    { label: "My Profile", icon: User },
    { label: "My ID Card", icon: ShieldCheck },
    { label: "My Responsibilities", icon: BriefcaseBusiness },
    { label: "My Modules", icon: ShieldCheck }
  ];

  const renderModule = moduleName => {
    const module = MODULES[moduleName];
    const permission = permissionFor(moduleName);

    if (!module || !permission) return null;

    const Icon = module.icon;

    return (
      <article className="lp-module-card" key={moduleName}>
        <div className="lp-module-top">
          <div className="lp-module-icon"><Icon size={21} /></div>
          <span className="lp-module-status">ASSIGNED</span>
        </div>

        <h3>{module.label}</h3>
        <p>{module.description}</p>

        <div className="lp-actions">
          {ACTIONS.map(([field, label]) => (
            <span
              key={field}
              className={permission[field] ? "lp-allowed" : "lp-denied"}
            >
              {permission[field] ? "✓" : "—"} {label}
            </span>
          ))}
        </div>

        <button
          className="lp-module-open"
          onClick={() => navigate(`module:${moduleName}`)}
          disabled={!permission.can_read}
          title={
            permission.can_read
              ? `Open ${module.label}`
              : "Read permission has not been granted"
          }
        >
          {permission.can_read ? "Open workspace" : "Read access not granted"}
          <ChevronRight size={16} />
        </button>
      </article>
    );
  };

  const renderOfficerCard = () => (
    <section className="lp-officer-id-card" id="nakss-officer-id-card">
      <div className="lp-id-card-header">
        <div className="lp-id-logos">
          <img src={nakssLogo} alt="NAKSS official logo" />
          <img src={kwcoedLogo} alt="KWCOED official logo" />
        </div>
        <div className="lp-id-heading">
          <span>OFFICIAL LEADERSHIP IDENTIFICATION</span>
          <h2>NAKSS KWCOED</h2>
          <p>Kwara State College of Education, Ilorin Chapter</p>
        </div>
        <span className="lp-id-status">ACTIVE</span>
      </div>

      <div className="lp-id-card-body">
        <div className="lp-id-photo">
          {passportUrl ? (
            <img src={passportUrl} alt={`${name} passport`} />
          ) : (
            <div className="lp-id-photo-empty">
              <User size={34} />
              <span>Passport unavailable</span>
            </div>
          )}
        </div>

        <div className="lp-id-details">
          <span className="lp-id-label">OFFICER'S FULL NAME</span>
          <h3>{name}</h3>

          <div className="lp-id-fields">
            <div>
              <span>OFFICIAL POSITION</span>
              <strong>{positionName}</strong>
            </div>
            <div>
              <span>COUNCIL</span>
              <strong>{councilName}</strong>
            </div>
            <div>
              <span>MEMBERSHIP ID</span>
              <strong>{member?.membership_id || "Not available"}</strong>
            </div>
            <div>
              <span>ACADEMIC SESSION</span>
              <strong>
                {primaryPosition?.academic_session ||
                  member?.academic_session ||
                  "Not available"}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div className="lp-id-card-footer">
        <strong>UNITY AND STRENGTH FOR NATIONALISM.</strong>
        <span><ShieldCheck size={16} /> VERIFIED APPOINTMENT</span>
      </div>
    </section>
  );

  const renderIdCardPage = () => (
    <section className="lp-panel lp-id-page">
      <div className="lp-panel-heading lp-id-page-heading">
        <div>
          <span>OFFICIAL LEADERSHIP IDENTIFICATION</span>
          <h2>My ID Card</h2>
        </div>
        <ShieldCheck />
      </div>

      <p className="lp-id-instructions">
        Your official NAKSS KWCOED leadership identity card.
        Confirm that your name, appointment details and passport
        photograph are correct before printing.
      </p>

      {renderOfficerCard()}

      <div className="lp-id-print-actions">
        <button
          type="button"
          className="lp-id-print-button"
          onClick={() => window.print()}
        >
          <Printer size={18} />
          Print ID Card
        </button>
      </div>
    </section>
  );

  const renderOverview = () => (
    <>
      <section className="lp-welcome">
        <div>
          <span className="lp-eyebrow">OFFICIAL OFFICER WORKSPACE</span>
          <h1>Welcome, {name}</h1>
          <p>
            Manage your assigned responsibilities and access
            authorized NAKSS KWCOED resources.
          </p>
          <div className="lp-welcome-tags">
            <span><ShieldCheck size={14} /> Active Officer</span>
            <span><Landmark size={14} /> {councilName}</span>
          </div>
        </div>
        <div className="lp-welcome-symbol"><Crown size={62} /></div>
      </section>

      {renderOfficerCard()}

      <section className="lp-stat-grid">
        <article className="lp-stat-card">
          <span className="lp-stat-icon blue"><ShieldCheck /></span>
          <div><small>Active Appointments</small><strong>{activeAssignments.length}</strong></div>
        </article>
        <article className="lp-stat-card">
          <span className="lp-stat-icon green"><BookOpen /></span>
          <div><small>Assigned Modules</small><strong>{accessibleModules.length}</strong></div>
        </article>
        <article className="lp-stat-card">
          <span className="lp-stat-icon gold"><Bell /></span>
          <div><small>Unread Notifications</small><strong>{unreadCount}</strong></div>
        </article>
        <article className="lp-stat-card">
          <span className="lp-stat-icon navy"><Activity /></span>
          <div><small>Permission Records</small><strong>{permissions.length}</strong></div>
        </article>
      </section>

      <section className="lp-panel">
        <div className="lp-panel-heading">
          <div>
            <span>YOUR LEADERSHIP</span>
            <h2>Appointment Information</h2>
          </div>
          <Crown />
        </div>

        <div className="lp-appointment-list">
          {activeAssignments.length ? activeAssignments.map(item => {
            const position = getPosition(item);
            const senate = position?.council === "senate";

            return (
              <article className="lp-appointment" key={item.id}>
                <div className="lp-appointment-icon">
                  {senate ? <Landmark /> : <Crown />}
                </div>
                <div className="lp-appointment-info">
                  <span>{senate ? "SENATE COUNCIL" : "EXECUTIVE COUNCIL"}</span>
                  <h3>{position?.position_name || "Leadership Officer"}</h3>
                  <p><CalendarDays size={14} /> {item.academic_session || "Current academic session"}</p>
                </div>
                <span className="lp-active-label">ACTIVE</span>
              </article>
            );
          }) : (
            <div className="lp-empty">No active leadership appointment was found.</div>
          )}
        </div>
      </section>

      <section className="lp-panel">
        <div className="lp-panel-heading">
          <div>
            <span>AUTHORIZED ACCESS</span>
            <h2>Your Assigned Modules</h2>
          </div>
          <BookOpen />
        </div>

        {loading ? (
          <div className="lp-empty">Loading assigned modules...</div>
        ) : accessibleModules.length ? (
          <div className="lp-module-grid">
            {accessibleModules.slice(0, 4).map(([key]) => renderModule(key))}
          </div>
        ) : (
          <div className="lp-empty">
            <Lock size={25} />
            <strong>No module access has been assigned.</strong>
            <span>Contact the administrator to receive your individual permissions.</span>
          </div>
        )}

        <button className="lp-secondary-button" onClick={() => navigate("My Modules")}>
          View all assigned modules <ChevronRight size={16} />
        </button>
      </section>

      <section className="lp-panel">
        <div className="lp-panel-heading">
          <div>
            <span>PERSONAL UPDATES</span>
            <h2>Recent Notifications</h2>
          </div>
          <Bell />
        </div>
        {renderNotifications(true)}
      </section>
    </>
  );

  const renderNotifications = compact => {
    if (notificationLoading) {
      return <div className="lp-empty">Loading notifications...</div>;
    }

    if (!notifications.length) {
      return (
        <div className="lp-empty">
          <Bell size={25} />
          <strong>You are all caught up.</strong>
          <span>New personal notifications will appear here.</span>
        </div>
      );
    }

    return (
      <div className="lp-notification-list">
        {(compact ? notifications.slice(0, 4) : notifications).map(item => (
          <article
            key={item.id}
            className={`lp-notification ${item.is_read ? "" : "unread"}`}
          >
            <div className="lp-notification-icon"><Bell size={17} /></div>
            <div className="lp-notification-content">
              <strong>{item.title || "Association notification"}</strong>
              <p>{item.message}</p>
              <small>{formatDate(item.created_at)}</small>
            </div>
            {!item.is_read && (
              <button onClick={() => markNotificationRead(item)}>
                Mark read
              </button>
            )}
          </article>
        ))}
      </div>
    );
  };

  const renderResponsibilities = () => {
    const duties = RESPONSIBILITIES[positionName] || [
      "Carry out duties assigned by the association.",
      "Follow the association constitution and approved decisions.",
      "Maintain accountability in assigned responsibilities."
    ];

    return (
      <section className="lp-panel">
        <div className="lp-panel-heading">
          <div>
            <span>YOUR OFFICIAL DUTIES</span>
            <h2>My Responsibilities</h2>
          </div>
          <BriefcaseBusiness />
        </div>

        <div className="lp-responsibility-intro">
          <strong>{positionName}</strong>
          <span>{councilName}</span>
          <p>
            These are general role responsibilities. The association's
            constitution, approved decisions and administrator instructions
            remain authoritative.
          </p>
        </div>

        <div className="lp-duty-list">
          {duties.map((duty, index) => (
            <article key={index}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{duty}</p>
              <CheckCircle2 size={19} />
            </article>
          ))}
        </div>

        <div className="lp-info-note">
          <ShieldCheck size={20} />
          <p>
            Your responsibilities do not automatically grant database
            access. Your module permissions determine what you can do
            inside this portal.
          </p>
        </div>
      </section>
    );
  };

  const renderModules = () => (
    <section className="lp-panel">
      <div className="lp-panel-heading">
        <div>
          <span>INDIVIDUAL ACCESS CONTROL</span>
          <h2>My Authorized Modules</h2>
        </div>
        <ShieldCheck />
      </div>

      {error && <div className="lp-error">{error}</div>}

      {loading ? (
        <div className="lp-empty">Loading your access permissions...</div>
      ) : accessibleModules.length ? (
        <div className="lp-module-grid">
          {accessibleModules.map(([key]) => renderModule(key))}
        </div>
      ) : (
        <div className="lp-empty">
          <Lock size={27} />
          <strong>No modules have been assigned to your account.</strong>
          <span>Your administrator controls your individual access.</span>
        </div>
      )}

      <div className="lp-info-note">
        <Lock size={20} />
        <p>
          Access is limited to the permissions assigned to your account.
          Appointment alone does not grant administrative privileges.
        </p>
      </div>
    </section>
  );

  const renderModuleWorkspace = moduleName => {
    const module = MODULES[moduleName];
    const permission = permissionFor(moduleName);

    if (!module || !permission) {
      return (
        <section className="lp-panel">
          <div className="lp-error">This module is not assigned to your account.</div>
        </section>
      );
    }

    const Icon = module.icon;

    return (
      <section className="lp-panel">
        <div className="lp-panel-heading">
          <div>
            <span>AUTHORIZED MODULE WORKSPACE</span>
            <h2>{module.label}</h2>
          </div>
          <Icon />
        </div>

        <p className="lp-module-description">{module.description}</p>

        <div className="lp-permission-summary">
          {ACTIONS.map(([field, label]) => (
            <div key={field}>
              <span className={permission[field] ? "lp-allowed" : "lp-denied"}>
                {permission[field] ? "✓" : "—"}
              </span>
              <strong>{label}</strong>
              <small>{permission[field] ? "Granted" : "Not granted"}</small>
            </div>
          ))}
        </div>

        {!permission.can_read ? (
          <div className="lp-empty">
            <Lock size={25} />
            <strong>Read access has not been granted.</strong>
            <span>Contact the administrator if you require access.</span>
          </div>
        ) : (
          <div className="lp-module-coming">
            <div className="lp-module-coming-icon"><GraduationCap size={30} /></div>
            <h3>Module access verified</h3>
            <p>
              Your permission to access this module is recorded. Its
              operational records and management actions must be connected
              to the approved database workflow before they are enabled.
            </p>
            <span>
              {permission.can_create || permission.can_update || permission.can_delete
                ? "Your additional action permissions are recorded but are not yet exposed as operational controls."
                : "Your current access is read-only or restricted."}
            </span>
          </div>
        )}
      </section>
    );
  };

  const renderPage = () => {
    if (activePage === "Overview") return renderOverview();
    if (activePage === "My Profile") {
      return (
        <section className="lp-panel">
          <div className="lp-panel-heading">
            <div><span>PERSONAL INFORMATION</span><h2>My Profile</h2></div>
            <User />
          </div>
          <div className="lp-profile-card">
            <div className="lp-avatar lp-profile-photo">
              {passportUrl ? (
                <img src={passportUrl} alt={`${name} passport`} />
              ) : (
                <User size={30} />
              )}
            </div>
            <div><h3>{name}</h3><span>{positionName}</span><small>{councilName}</small></div>
          </div>

          {renderOfficerCard()}
          <div className="lp-profile-grid">
            {[
              ["Full Name", member?.full_name],
              ["Email Address", member?.email],
              ["Phone Number", member?.phone],
              ["Membership ID", member?.membership_id],
              ["Department", member?.department],
              ["Course of Study", member?.course_of_study],
              ["Academic Session", member?.academic_session],
              ["Account Status", member?.account_status]
            ].map(([label, value]) => (
              <div key={label}><span>{label}</span><strong>{value || "Not available"}</strong></div>
            ))}
          </div>
        </section>
      );
    }
    if (activePage === "My ID Card") return renderIdCardPage();
    if (activePage === "My Responsibilities") return renderResponsibilities();
    if (activePage === "My Modules") return renderModules();
    if (activePage === "Notifications") {
      return (
        <section className="lp-panel">
          <div className="lp-panel-heading">
            <div><span>PERSONAL UPDATES</span><h2>Notifications</h2></div>
            <Bell />
          </div>
          {renderNotifications(false)}
        </section>
      );
    }
    if (activePage.startsWith("module:")) {
      return renderModuleWorkspace(activePage.split(":")[1]);
    }
    if (activePage === "Documents" || activePage === "Reports") {
      const key = activePage === "Documents" ? "association_documents" : "reports";
      if (!hasAccess(key)) {
        return (
          <section className="lp-panel">
            <div className="lp-empty"><Lock size={25} /><strong>Access not assigned</strong><span>Your administrator has not granted access to this section.</span></div>
          </section>
        );
      }
      return renderModuleWorkspace(key);
    }
    return renderOverview();
  };

  return (
    <div className="leadership-layout">
      {sidebarOpen && (
        <button className="lp-backdrop" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />
      )}

      <aside className={`lp-sidebar ${sidebarOpen ? "lp-sidebar-open" : ""}`}>
        <div className="lp-sidebar-brand">
          <div className="lp-brand-logo"><ShieldCheck size={26} /></div>
          <div><strong>NAKSS KWCOED</strong><span>LEADERSHIP PORTAL</span></div>
          <button className="lp-mobile-close" onClick={() => setSidebarOpen(false)}><X /></button>
        </div>

        <div className="lp-sidebar-officer">
          <div className="lp-sidebar-avatar lp-photo-avatar">
            {passportUrl ? (
              <img src={passportUrl} alt={`${name} passport`} />
            ) : (
              <User size={20} />
            )}
          </div>
          <div><strong>{name}</strong><span>{positionName}</span></div>
        </div>

        <nav className="lp-navigation">
          <span className="lp-nav-label">WORKSPACE</span>
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                className={activePage === item.label ? "active" : ""}
                onClick={() => navigate(item.label)}
              >
                <Icon size={18} /><span>{item.label}</span>
                {activePage === item.label && <ChevronRight size={16} />}
              </button>
            );
          })}

          <span className="lp-nav-label">MY ACCESS</span>
          <button className={activePage === "Notifications" ? "active" : ""} onClick={() => navigate("Notifications")}>
            <Bell size={18} /><span>Notifications</span>
            {unreadCount > 0 && <b className="lp-nav-count">{unreadCount}</b>}
          </button>
          <button className={activePage === "Documents" ? "active" : ""} onClick={() => navigate("Documents")}>
            <FolderOpen size={18} /><span>Documents</span>
          </button>
          <button className={activePage === "Reports" ? "active" : ""} onClick={() => navigate("Reports")}>
            <BarChart3 size={18} /><span>Reports</span>
          </button>

          <span className="lp-nav-label">ACCOUNT</span>
          <button onClick={refreshPortal} disabled={loading}>
            <RefreshCw size={18} /><span>Refresh Portal</span>
          </button>
          <button className="lp-sidebar-logout" onClick={logout}>
            <LogOut size={18} /><span>Sign Out</span>
          </button>
        </nav>

        <div className="lp-sidebar-footer">
          <strong>UNITY AND STRENGTH</strong>
          <span>FOR NATIONALISM.</span>
          <small>KWCOED ILORIN CHAPTER</small>
        </div>
      </aside>

      <main className="lp-main">
        <header className="lp-topbar">
          <button className="lp-menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu /></button>
          <div className="lp-topbar-title">
            <strong>Leadership Workspace</strong>
            <span>{councilName} · {positionName}</span>
          </div>
          <div className="lp-topbar-actions">
            <button className="lp-icon-button" onClick={() => setShowNotifications(!showNotifications)} aria-label="Notifications">
              <Bell size={20} />
              {unreadCount > 0 && <i>{unreadCount}</i>}
            </button>
            <div className="lp-topbar-user">
              <div className="lp-topbar-avatar lp-photo-avatar">
                {passportUrl ? (
                  <img src={passportUrl} alt={`${name} passport`} />
                ) : (
                  <User size={19} />
                )}
              </div>
              <div><strong>{name}</strong><span>Active Officer</span></div>
            </div>
          </div>
          {showNotifications && (
            <div className="lp-notification-popover">
              <div className="lp-popover-heading"><strong>Notifications</strong><button onClick={() => navigate("Notifications")}>View all</button></div>
              {renderNotifications(true)}
            </div>
          )}
        </header>

        <div className="lp-page">
          <div className="lp-page-heading">
            <div><span>NAKSS KWCOED MANAGEMENT SYSTEM</span><h2>{activePage.startsWith("module:") ? MODULES[activePage.split(":")[1]]?.label : activePage}</h2></div>
            <button onClick={refreshPortal} disabled={loading}><RefreshCw size={16} /> Refresh</button>
          </div>

          {error && <div className="lp-error">{error}</div>}
          {renderPage()}

          <footer className="lp-footer">
            <span>NAKSS KWCOED Management System</span>
            <strong>Unity and Strength for Nationalism.</strong>
          </footer>
        </div>
      </main>
    </div>
  );
}
