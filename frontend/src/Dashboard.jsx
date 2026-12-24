
import { useEffect, useState } from "react";
import {
  LayoutDashboard, UserRound, IdCard, CalendarDays,
  Megaphone, HeartHandshake, FolderOpen, ChartColumn,
  Settings, LogOut, Bell, ChevronDown, Menu, X,
  Users, ShieldCheck, ArrowUpRight, ArrowRight,
  Zap, Handshake, MessageCircle, Send, GraduationCap,
  FileText, CalendarCheck, CircleUserRound, Clock,
  MapPin
} from "lucide-react";

import { supabase } from "./lib/supabase";
import nakssLogo from "./assets/nakss-logo.jpg";
import kwcoedLogo from "./assets/kwcoed-logo.jpg";
import campusBackground from "./assets/campus-background.jpg";
import "./Dashboard.css";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "My Profile", icon: UserRound },
  { label: "Membership Card", icon: IdCard },
  { label: "Events & Programmes", icon: CalendarDays },
  { label: "News & Announcements", icon: Megaphone },
  { label: "Welfare Services", icon: HeartHandshake },
  { label: "Association Documents", icon: FolderOpen },
  { label: "Reports", icon: ChartColumn },
  { label: "Settings", icon: Settings }
];

function formatDate(value) {
  if (!value) return "Date not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date not specified";

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function formatDateTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

export default function Dashboard({ member, onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [announcements, setAnnouncements] = useState([]);
  const [events, setEvents] = useState([]);

  const [totalMembers, setTotalMembers] = useState("—");
  const [announcementCount, setAnnouncementCount] = useState("—");
  const [eventCount, setEventCount] = useState("—");

  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [passportUrl, setPassportUrl] = useState("");

  const fullName = member?.full_name || "NAKSS Member";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0])
    .join("")
    .toUpperCase();

  const membershipStatus = member?.account_status || "active";

  const isActiveMember =
    membershipStatus.toLowerCase() === "active";

  function navigate(page) {
    setActivePage(page);
    setSidebarOpen(false);
    setNotificationsOpen(false);
  }

  useEffect(() => {
    let mounted = true;

    async function loadDashboardData() {
      setLoading(true);
      setDataError("");

      const now = new Date().toISOString();

      try {
        const [
          memberCountResult,
          announcementResult,
          eventResult
        ] = await Promise.all([
          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .eq("account_status", "active"),

          supabase
            .from("announcements")
            .select(
              "id,title,content,category,published_at,created_at"
            )
            .eq("is_published", true)
            .order("published_at", {
              ascending: false,
              nullsFirst: false
            })
            .limit(10),

          supabase
            .from("events")
            .select(
              "id,title,description,venue,event_date,event_end_date,status"
            )
            .eq("status", "upcoming")
            .gte("event_date", now)
            .order("event_date", { ascending: true })
            .limit(10)
        ]);

        if (!mounted) return;

        if (!memberCountResult.error &&
            memberCountResult.count !== null) {
          setTotalMembers(memberCountResult.count);
        }

        if (announcementResult.error) {
          console.error(
            "Announcement loading error:",
            announcementResult.error
          );
        } else {
          setAnnouncements(announcementResult.data || []);
          setAnnouncementCount(
            announcementResult.data?.length || 0
          );
        }

        if (eventResult.error) {
          console.error(
            "Event loading error:",
            eventResult.error
          );
        } else {
          setEvents(eventResult.data || []);
          setEventCount(eventResult.data?.length || 0);
        }

        if (
          memberCountResult.error ||
          announcementResult.error ||
          eventResult.error
        ) {
          setDataError(
            "Some dashboard information could not be loaded. Please refresh or try again later."
          );
        }
      } catch (error) {
        console.error("Dashboard loading error:", error);

        if (mounted) {
          setDataError(
            "Unable to load dashboard information. Please try again."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadDashboardData();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadPassport() {
      setPassportUrl("");

      if (!member?.passport_url) return;

      const passportPath = member.passport_url;

      // Support an existing full URL if one is already stored.
      if (
        passportPath.startsWith("https://") ||
        passportPath.startsWith("http://")
      ) {
        if (mounted) setPassportUrl(passportPath);
        return;
      }

      const { data, error } = await supabase.storage
        .from("member-passports")
        .createSignedUrl(passportPath, 3600);

      if (!mounted) return;

      if (error) {
        console.error("Passport loading error:", error);
        return;
      }

      setPassportUrl(data?.signedUrl || "");
    }

    loadPassport();

    return () => {
      mounted = false;
    };
  }, [member?.passport_url]);

  function renderAnnouncement(item) {
    return (
      <article
        className="member-record"
        key={item.id}
        style={{
          padding: "16px",
          borderBottom: "1px solid #edf0f5"
        }}
      >
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap"
        }}>
          <strong>{item.title}</strong>
          <small style={{ color: "#087a48" }}>
            {item.category || "Announcement"}
          </small>
        </div>

        <p style={{
          color: "#718078",
          lineHeight: 1.6,
          margin: "9px 0"
        }}>
          {item.content || "No additional details provided."}
        </p>

        <small style={{ color: "#8791a2" }}>
          {formatDate(item.published_at || item.created_at)}
        </small>
      </article>
    );
  }

  function renderEvent(item) {
    return (
      <article
        className="member-record"
        key={item.id}
        style={{
          padding: "16px",
          borderBottom: "1px solid #edf0f5"
        }}
      >
        <strong>{item.title}</strong>

        <p style={{
          color: "#718078",
          lineHeight: 1.6,
          margin: "8px 0"
        }}>
          {item.description || "Event details will be provided by the association."}
        </p>

        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "14px",
          color: "#718078",
          fontSize: "13px"
        }}>
          <span>
            <CalendarDays size={14} />
            {" "}{formatDate(item.event_date)}
          </span>

          {item.venue && (
            <span>
              <MapPin size={14} />
              {" "}{item.venue}
            </span>
          )}
        </div>
      </article>
    );
  }

  function renderContent() {
    if (activePage === "Dashboard") {
      return (
        <>
          <section className="member-welcome">
            <div className="welcome-content">
              <span className="welcome-script">WELCOME BACK</span>
              <h1>{fullName}!</h1>
              <p>
                Your active membership makes our association
                stronger. Thank you for being part of our community.
              </p>
              <span className="welcome-accent"></span>
              <strong className="welcome-motto">
                UNITY <span>•</span> SERVICE <span>•</span> PROGRESS
              </strong>
            </div>

            <div className="welcome-image">
              <img src={campusBackground} alt="KWCOED campus" />
              <div className="welcome-image-overlay">
                <GraduationCap size={38} />
                <strong>
                  One Association.<br />
                  One United Community.
                </strong>
                <span>KWCOED ILORIN CHAPTER</span>
              </div>
            </div>
          </section>

          {dataError && (
            <div className="card-notice" role="status">
              <ShieldCheck size={22} />
              <div>
                <strong>Dashboard data notice</strong>
                <p>{dataError}</p>
              </div>
            </div>
          )}

          <section className="member-stats">
            <article className="member-stat">
              <div className="stat-icon navy"><Users /></div>
              <div>
                <span>Total Members</span>
                <strong>{loading ? "..." : totalMembers}</strong>
                <small>Active association members</small>
              </div>
            </article>

            <article className="member-stat">
              <div className="stat-icon green"><CalendarCheck /></div>
              <div>
                <span>Upcoming Events</span>
                <strong>{loading ? "..." : eventCount}</strong>
                <small>Upcoming programmes</small>
              </div>
            </article>

            <article className="member-stat">
              <div className="stat-icon gold"><FileText /></div>
              <div>
                <span>New Announcements</span>
                <strong>{loading ? "..." : announcementCount}</strong>
                <small>Published association news</small>
              </div>
            </article>

            <article className="member-stat">
              <div className="stat-icon navy"><ShieldCheck /></div>
              <div>
                <span>Membership Status</span>
                <strong className="active-status">
                  <ShieldCheck size={17} />
                  {membershipStatus}
                </strong>
                <small>Account status</small>
              </div>
            </article>
          </section>

          <section className="member-content-grid">
            <article className="member-panel announcements-panel">
              <div className="member-panel-header">
                <h2><Megaphone size={19} /> Latest Announcements</h2>
                <button onClick={() => navigate("News & Announcements")}>
                  View All <ArrowRight size={15} />
                </button>
              </div>

              {loading ? (
                <div className="empty-content">
                  <strong>Loading announcements...</strong>
                </div>
              ) : announcements.length > 0 ? (
                <div>
                  {announcements.slice(0, 4).map(renderAnnouncement)}
                </div>
              ) : (
                <div className="empty-content">
                  <div className="empty-content-icon"><Megaphone /></div>
                  <strong>No announcements available yet</strong>
                  <p>
                    New association announcements will appear here
                    when they are published.
                  </p>
                </div>
              )}
            </article>

            <div className="member-right-column">
              <article className="member-panel shortcuts-panel">
                <div className="member-panel-header">
                  <h2><Zap size={19} /> Quick Shortcuts</h2>
                  <ArrowUpRight size={19} />
                </div>

                <div className="shortcut-grid">
                  <button onClick={() => navigate("My Profile")}>
                    <span className="shortcut-icon blue"><UserRound /></span>
                    <strong>View Profile</strong>
                  </button>

                  <button onClick={() => navigate("Membership Card")}>
                    <span className="shortcut-icon green"><IdCard /></span>
                    <strong>Membership Card</strong>
                  </button>

                  <button onClick={() => navigate("Events & Programmes")}>
                    <span className="shortcut-icon yellow"><CalendarDays /></span>
                    <strong>Browse Events</strong>
                  </button>

                  <button onClick={() => navigate("Association Documents")}>
                    <span className="shortcut-icon blue"><FolderOpen /></span>
                    <strong>Documents</strong>
                  </button>
                </div>
              </article>

              <article className="member-panel events-panel">
                <div className="member-panel-header">
                  <h2><CalendarDays size={19} /> Upcoming Events</h2>
                  <button onClick={() => navigate("Events & Programmes")}>
                    View All <ArrowRight size={15} />
                  </button>
                </div>

                {loading ? (
                  <div className="empty-event">
                    <CalendarDays size={30} />
                    <div><strong>Loading events...</strong></div>
                  </div>
                ) : events.length > 0 ? (
                  <div>
                    {events.slice(0, 3).map(renderEvent)}
                  </div>
                ) : (
                  <div className="empty-event">
                    <CalendarDays size={30} />
                    <div>
                      <strong>No upcoming events</strong>
                      <p>Published events will appear here.</p>
                    </div>
                  </div>
                )}
              </article>
            </div>
          </section>
        </>
      );
    }

    if (activePage === "My Profile") {
      const profileFields = [
        ["Full Name", member?.full_name],
        ["Email Address", member?.email],
        ["Phone Number", member?.phone],
        ["State of Origin", member?.state_of_origin],
        ["Local Government Area", member?.lga],
        ["Hometown", member?.hometown],
        ["Matric Number", member?.matric_number],
        ["Department", member?.department],
        ["Course of Study", member?.course_of_study],
        ["NCE Class", member?.nce_class],
        ["Academic Session", member?.academic_session],
        ["Membership ID", member?.membership_id]
      ];

      return (
        <section className="member-panel detail-panel">
          <div className="detail-heading">
            <CircleUserRound size={25} />
            <div>
              <h2>My Profile</h2>
              <p>Your registered membership information.</p>
            </div>
          </div>

          <div className="profile-summary">
            {passportUrl ? (
              <img src={passportUrl} alt={fullName} />
            ) : (
              <div className="profile-initials">{initials}</div>
            )}
            <div>
              <h3>{fullName}</h3>
              <span>
                <ShieldCheck size={15} />
                {membershipStatus} Member
              </span>
            </div>
          </div>

          <div className="profile-details-grid">
            {profileFields.map(([label, value]) => (
              <div className="profile-detail" key={label}>
                <span>{label}</span>
                <strong>{value || "Not available"}</strong>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (activePage === "Membership Card") {
      return (
        <section className="member-panel detail-panel">
          <div className="detail-heading">
            <IdCard size={25} />
            <div>
              <h2>My Membership Card</h2>
              <p>Your official NAKSS membership identification.</p>
            </div>
          </div>

          <div className="card-notice">
            <ShieldCheck size={22} />
            <div>
              <strong>Official membership identification</strong>
              <p>
                This card displays your registered membership details.
                Online QR verification is not yet activated.
              </p>
            </div>
          </div>

          <div className="membership-card-preview">
            <div className="id-card-top">
              <div className="card-preview-logos">
                <img src={nakssLogo} alt="NAKSS" />
                <img src={kwcoedLogo} alt="KWCOED" />
              </div>
              <div className="id-card-heading">
                <span>OFFICIAL MEMBERSHIP IDENTIFICATION</span>
                <h2>NAKSS KWCOED</h2>
                <p>Kwara State College of Education, Ilorin Chapter</p>
              </div>
            </div>

            <div className="id-card-body">
              <div className="id-card-photo">
                {passportUrl ? (
                  <img src={passportUrl} alt={fullName} />
                ) : (
                  <div className="profile-initials">{initials}</div>
                )}
              </div>

              <div className="id-card-details">
                <div className="id-card-name">
                  <small>FULL NAME</small>
                  <strong>{fullName}</strong>
                </div>

                <div className="id-card-fields">
                  <div>
                    <small>MEMBERSHIP NUMBER</small>
                    <strong>{member?.membership_id || "Pending assignment"}</strong>
                  </div>
                  <div>
                    <small>DEPARTMENT</small>
                    <strong>{member?.department || "Not provided"}</strong>
                  </div>
                  <div>
                    <small>PROGRAMME</small>
                    <strong>{member?.course_of_study || member?.nce_class || "Not provided"}</strong>
                  </div>
                  <div>
                    <small>ACADEMIC SESSION</small>
                    <strong>{member?.academic_session || "Not provided"}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="id-card-bottom">
              <strong>UNITY AND STRENGTH FOR NATIONALISM.</strong>
              <span className="id-card-status">
                <i></i> {membershipStatus.toUpperCase()}
              </span>
            </div>
          </div>
        </section>
      );
    }

    if (activePage === "Events & Programmes") {
      return (
        <section className="member-panel detail-panel">
          <div className="detail-heading">
            <CalendarDays size={25} />
            <div>
              <h2>Events & Programmes</h2>
              <p>Discover association programmes, meetings and upcoming events.</p>
            </div>
          </div>

          {loading ? (
            <div className="empty-content">
              <strong>Loading events...</strong>
            </div>
          ) : events.length > 0 ? (
            <div>{events.map(renderEvent)}</div>
          ) : (
            <div className="empty-content section-empty">
              <div className="empty-content-icon"><CalendarDays /></div>
              <strong>No upcoming events available</strong>
              <p>New published events will appear here.</p>
            </div>
          )}
        </section>
      );
    }

    if (activePage === "News & Announcements") {
      return (
        <section className="member-panel detail-panel">
          <div className="detail-heading">
            <Megaphone size={25} />
            <div>
              <h2>News & Announcements</h2>
              <p>Stay informed about official NAKSS announcements and updates.</p>
            </div>
          </div>

          {loading ? (
            <div className="empty-content">
              <strong>Loading announcements...</strong>
            </div>
          ) : announcements.length > 0 ? (
            <div>{announcements.map(renderAnnouncement)}</div>
          ) : (
            <div className="empty-content section-empty">
              <div className="empty-content-icon"><Megaphone /></div>
              <strong>No announcements available</strong>
              <p>Official association updates will appear here.</p>
            </div>
          )}
        </section>
      );
    }

    const descriptions = {
      "Welfare Services": "Access member welfare information and submit welfare requests.",
      "Association Documents": "Access official association documents and approved resources.",
      "Reports": "View reports and information made available to members.",
      "Settings": "Manage your account preferences and security."
    };

    const pageIcons = {
      "Welfare Services": HeartHandshake,
      "Association Documents": FolderOpen,
      "Reports": ChartColumn,
      "Settings": Settings
    };

    const PageIcon = pageIcons[activePage] || GraduationCap;

    return (
      <section className="member-panel detail-panel">
        <div className="detail-heading">
          <PageIcon size={25} />
          <div>
            <h2>{activePage}</h2>
            <p>{descriptions[activePage]}</p>
          </div>
        </div>

        <div className="empty-content section-empty">
          <div className="empty-content-icon"><FolderOpen /></div>
          <strong>This section is being prepared</strong>
          <p>
            Information and services for this section will appear
            here when they are connected to the association database.
          </p>
        </div>
      </section>
    );
  }

  return (
    <div className="member-dashboard">
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`member-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <button
          className="sidebar-close"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close menu"
        >
          <X />
        </button>

        <div className="sidebar-brand">
          <img src={nakssLogo} alt="NAKSS official logo" />
          <h2>NAKSS</h2>
          <span>KWCOED ILORIN CHAPTER</span>
        </div>

        <div className="sidebar-motto">
          Unity and Strength for Nationalism. ✊
        </div>

        <nav className="sidebar-navigation">
          <span className="sidebar-label">MEMBER MENU</span>

          {navigation.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                className={activePage === item.label ? "active" : ""}
                onClick={() => navigate(item.label)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
                {activePage === item.label && <ChevronDown size={15} />}
              </button>
            );
          })}

          <button className="sidebar-logout" onClick={onLogout}>
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-wave"></div>
          <strong>NAKSS KWCOED</strong>
          <span>Ilorin Chapter</span>
          <small>© 2026. All Rights Reserved.</small>
        </div>
      </aside>

      <main className="member-main">
        <header className="member-topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu />
          </button>

          <div className="institution-brand">
            <div className="institution-logos">
              <img src={nakssLogo} alt="NAKSS logo" />
              <span></span>
              <img src={kwcoedLogo} alt="KWCOED logo" />
            </div>

            <div className="institution-text">
              <strong>National Association of Kwara State Students</strong>
              <b>Kwara State College of Education Ilorin Chapter</b>
              <small>Unity and Strength for Nationalism. ✊</small>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="notification-wrap">
              <button
                className="notification-button"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                aria-label="Notifications"
              >
                <Bell size={20} />
                <span className="notification-count">0</span>
              </button>

              {notificationsOpen && (
                <div className="notification-dropdown">
                  <strong>Notifications</strong>
                  <p>Notification services will be connected after the database fields are confirmed.</p>
                </div>
              )}
            </div>

            <div className="topbar-profile">
              {passportUrl ? (
                <img src={passportUrl} alt={fullName} />
              ) : (
                <span className="topbar-avatar">{initials}</span>
              )}

              <div>
                <strong>{fullName}</strong>
                <small><i></i> Member</small>
              </div>

              <ChevronDown size={17} />
            </div>
          </div>
        </header>

        <div className="member-page-content">
          <div className="page-title-row">
            <div>
              <span>NAKSS KWCOED MEMBER PORTAL</span>
              <h1>{activePage}</h1>
            </div>

            <div className="member-breadcrumb">
              Home <ArrowRight size={13} /> {activePage}
            </div>
          </div>

          {renderContent()}

          <footer className="member-bottom-banner">
            <div className="footer-slogan">
              <Handshake size={30} />
              <strong>Together, We Build A Greater NAKSS!</strong>
            </div>

            <div className="footer-socials">
              <span>Follow Us:</span>
              <a href="#facebook" aria-label="Facebook">
                <span style={{ fontWeight: 800, fontSize: "19px" }}>f</span>
              </a>
              <a href="#whatsapp" aria-label="WhatsApp">
                <MessageCircle />
              </a>
              <a href="#telegram" aria-label="Telegram">
                <Send />
              </a>
              <a href="#youtube" aria-label="YouTube">
                <span style={{ fontWeight: 800, fontSize: "17px" }}>▶</span>
              </a>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
