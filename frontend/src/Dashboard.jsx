
import { useState } from "react";
import {
  LayoutDashboard, UserRound, IdCard, CalendarDays,
  Megaphone, HeartHandshake, FolderOpen, ChartColumn,
  Settings, LogOut, Bell, ChevronDown, Menu, X,
  Users, ShieldCheck, ArrowUpRight, ArrowRight,
  MapPin, Clock, Zap, Handshake, Globe,
  MessageCircle, Send, Video, GraduationCap,
  FileText, CalendarCheck, CircleUserRound,
  
} from "lucide-react";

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

export default function Dashboard({ member, onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const fullName = member?.full_name || "NAKSS Member";
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0])
    .join("")
    .toUpperCase();

  const passport = member?.passport_url;

  function navigate(page) {
    setActivePage(page);
    setSidebarOpen(false);
  }

  function renderContent() {
    if (activePage === "Dashboard") {
      return (
        <>
          <section className="member-welcome">
            <div className="welcome-content">
              <span className="welcome-script">Welcome Back,</span>
              <h1>{fullName}!</h1>
              <p>
                Your active membership keeps us stronger together.
                Thank you for being part of our community.
              </p>
              <span className="welcome-accent"></span>
              <div className="welcome-motto">
                UNITY <span>•</span> SERVICE <span>•</span> PROGRESS
              </div>
            </div>

            <div className="welcome-image">
              <img src={campusBackground} alt="KWCOED campus" />
              <div className="welcome-image-overlay">
                <GraduationCap size={42} />
                <strong>One Association.<br />One United Community.</strong>
                <span>KWCOED ILORIN CHAPTER</span>
              </div>
            </div>
          </section>

          <section className="member-stats">
            <article className="member-stat">
              <div className="stat-icon navy"><Users /></div>
              <div>
                <span>Total Members</span>
                <strong>—</strong>
                <small>Association membership</small>
              </div>
            </article>

            <article className="member-stat">
              <div className="stat-icon green"><CalendarCheck /></div>
              <div>
                <span>Upcoming Events</span>
                <strong>—</strong>
                <small>Published programmes</small>
              </div>
            </article>

            <article className="member-stat">
              <div className="stat-icon gold"><FileText /></div>
              <div>
                <span>New Announcements</span>
                <strong>—</strong>
                <small>Latest association news</small>
              </div>
            </article>

            <article className="member-stat">
              <div className="stat-icon navy"><ShieldCheck /></div>
              <div>
                <span>Membership Status</span>
                <strong className="active-status">
                  <ShieldCheck size={17} /> Active
                </strong>
                <small>Approved member account</small>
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

              <div className="empty-content">
                <div className="empty-content-icon"><Megaphone /></div>
                <strong>No announcements available yet</strong>
                <p>
                  New association announcements will appear here
                  when they are published.
                </p>
              </div>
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

                <div className="empty-event">
                  <CalendarDays size={30} />
                  <div>
                    <strong>No upcoming events</strong>
                    <p>Published events will appear here.</p>
                  </div>
                </div>
              </article>
            </div>
          </section>
        </>
      );
    }

    if (activePage === "My Profile") {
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
            {passport ? (
              <img src={passport} alt={fullName} />
            ) : (
              <div className="profile-initials">{initials}</div>
            )}
            <div>
              <h3>{fullName}</h3>
              <span><ShieldCheck size={15} /> Active Member</span>
            </div>
          </div>

          <div className="profile-details-grid">
            {[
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
            ].map(([label, value]) => (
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
              <strong>Membership card verification</strong>
              <p>
                Your official digital card will be displayed here
                once its generation and verification service is connected.
              </p>
            </div>
          </div>

          <div className="membership-card-preview">
            <div className="card-preview-logos">
              <img src={nakssLogo} alt="NAKSS" />
              <img src={kwcoedLogo} alt="KWCOED" />
            </div>
            <span>OFFICIAL MEMBERSHIP IDENTIFICATION</span>
            <h2>NAKSS KWCOED</h2>
            <p>Kwara State College of Education, Ilorin Chapter</p>
            <div className="card-preview-member">
              <div className="profile-initials">{initials}</div>
              <div>
                <strong>{fullName}</strong>
                <small>{member?.membership_id || "Membership ID pending"}</small>
              </div>
            </div>
            <span className="card-preview-footer">
              UNITY AND STRENGTH FOR NATIONALISM.
            </span>
          </div>
        </section>
      );
    }

    const descriptions = {
      "Events & Programmes": "Discover association programmes, meetings and upcoming events.",
      "News & Announcements": "Stay informed about official NAKSS announcements and updates.",
      "Welfare Services": "Access member welfare information and submit welfare requests.",
      "Association Documents": "Access official association documents and approved resources.",
      "Reports": "View reports and information made available to members.",
      "Settings": "Manage your account preferences and security."
    };

    return (
      <section className="member-panel detail-panel">
        <div className="detail-heading">
          <GraduationCap size={25} />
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
            here when they are made available by the association.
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
                  <p>You have no new notifications.</p>
                </div>
              )}
            </div>

            <div className="topbar-profile">
              {passport ? (
                <img src={passport} alt={fullName} />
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
              <a href="#facebook" aria-label="Facebook"><span style={{fontWeight:800,fontSize:"19px"}}>f</span></a>
              <a href="#whatsapp" aria-label="WhatsApp"><MessageCircle /></a>
              <a href="#telegram" aria-label="Telegram"><Send /></a>
              <a href="#youtube" aria-label="YouTube"><span style={{fontWeight:800,fontSize:"17px"}}>▶</span></a>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
