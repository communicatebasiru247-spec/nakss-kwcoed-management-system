
import { useEffect, useState } from "react";
import {
  Menu, X, ArrowRight, Users, ShieldCheck,
  GraduationCap, HeartHandshake, Target,
  Eye, Award, ChevronRight
} from "lucide-react";

import Register from "./Register";
import Login from "./Login";
import Application from "./Application";
import Dashboard from "./Dashboard";
import Admin from "./Admin";
import LeadershipPortal from "./LeadershipPortal";

import { supabase } from "./lib/supabase";
import nakssLogo from "./assets/nakss-logo.jpg";
import kwcoedLogo from "./assets/kwcoed-logo.jpg";
import "./App.css";

const executivePhotos = import.meta.glob(
  "./assets/executives/*.{jpg,jpeg,png,webp}",
  { eager: true, query: "?url", import: "default" }
);

const executiveCouncil = [
  { name: "Adedayo Oluwaseyi Paul", position: "President", photo: "president.jpg" },
  { name: "Mustapha Munira", position: "Vice President (Admin)", photo: "vice-president-admin.jpg" },
  { name: "Abdullateef Abdullahi Adeshina", position: "Vice President (Special)", photo: "vice-president-special.jpg" },
  { name: "Abdulsalam Abdulwariz Kayode", position: "General Secretary", photo: "general-secretary.jpg" },
  { name: "Yunus Maryam", position: "Assistant General Secretary", photo: "assistant-general-secretary.jpg" },
  { name: "Saheed Teslim Omokayode", position: "Treasurer 1", photo: "treasurer-1.jpg" },
  { name: "Aderibigbe Rukoyat", position: "Treasurer 2", photo: "treasurer-2.jpg" },
  { name: "Yusuf Robiah Abdulkadir", position: "Financial Secretary 1", photo: "financial-secretary-1.jpg" },
  { name: "Hussein Aishat O", position: "Financial Secretary 2", photo: "financial-secretary-2.jpg" },
  { name: "Soliu Khadijah Motunrayo", position: "PRO 1", photo: "pro-1.jpg" },
  { name: "Adam Idayat Olamide", position: "PRO 2", photo: "pro-2.jpg" },
  { name: "Owolabi Olamide", position: "Welfare Director", photo: "welfare-director.jpg" },
  { name: "Abdullah Kayode Adebayo", position: "Sports Director", photo: "sports-director.jpg" },
  { name: "Garuba Nafisat", position: "Social Directress", photo: "social-directress.jpg" }
];

const senateCouncil = [
  { name: "Saliman Halilulahi G.B", position: "Senate President", photo: "senate-president.jpg" },
  { name: "Abdulsalam Abdulbasit Alabi", position: "Deputy Senate President", photo: "deputy-senate-president.jpg" },
  { name: "Muhammed Abubakar Owolabi", position: "Clerk", photo: "clerk.jpg" },
  { name: "Katibi Taofeeq Suleiman", position: "Chief Whip", photo: "chief-whip.jpg" }
];

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState("home");
  const [memberProfile, setMemberProfile] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);
  const [leadershipAssignments, setLeadershipAssignments] = useState([]);

  const closeMenu = () => setMenuOpen(false);

  const openRegistration = () => {
    closeMenu();
    setCurrentPage("register");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openLogin = () => {
    closeMenu();
    setCurrentPage("login");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goHome = () => {
    setCurrentPage("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Restore and verify authenticated user access.
  useEffect(() => {
    let mounted = true;
    let requestId = 0;

    async function verifySession(session) {
      const currentRequest = ++requestId;

      if (!session?.user) {
        if (!mounted) return;

        setMemberProfile(null);
        setAdminProfile(null);
        setLeadershipAssignments([]);

        setCurrentPage(current =>
          current === "dashboard" || current === "admin"
            ? "home"
            : current
        );

        return;
      }

      try {
        const userId = session.user.id;

        const [
          adminResult,
          applicationResult,
          profileResult,
          leadershipResult
        ] = await Promise.all([
          supabase.rpc("is_admin_or_super_admin"),



          supabase
            .from("membership_applications")
            .select("status")
            .eq("user_id", userId)
            .maybeSingle(),

          supabase
            .from("profiles")
            .select(`
              id,
              membership_id,
              full_name,
              email,
              phone,
              state_of_origin,
              lga,
              hometown,
              matric_number,
              department,
              course_of_study,
              nce_class,
              academic_session,
              passport_url,
              account_status,
              card_verification_token
            `)
            .eq("id", userId)
            .maybeSingle(),

          supabase
            .from("leadership_assignments")
            .select(`
              id,
              user_id,
              position_id,
              academic_session,
              appointment_status,
              leadership_positions(position_name,council)
            `)
            .eq("user_id", userId)
            .eq("appointment_status", "active")
        ]);

        if (adminResult.error) {
          throw adminResult.error;
        }

        if (applicationResult.error) {
          throw applicationResult.error;
        }

        if (profileResult.error) {
          throw profileResult.error;
        }

        if (leadershipResult.error) {
          throw leadershipResult.error;
        }

        if (!mounted || currentRequest !== requestId) return;

        const application = applicationResult.data;
        const profile = profileResult.data;

        // Super Admin access is checked against Supabase.
        if (adminResult.data === true) {
          setAdminProfile({
            ...(profile || {}),
            email: session.user.email
          });

          setMemberProfile(null);
          setLeadershipAssignments([]);
          setCurrentPage("admin");
          return;
        }

        setAdminProfile(null);

        // Approved members with active leadership appointments
        // are routed to the shared Leadership Portal.
        if (
          application?.status === "approved" &&
          profile?.account_status === "active"
        ) {
          const activeAssignments = leadershipResult.data || [];

          setMemberProfile(profile);
          setLeadershipAssignments(activeAssignments);

          if (activeAssignments.length > 0) {
            setCurrentPage("leadership");
          } else {
            setCurrentPage("dashboard");
          }
        } else {
          setMemberProfile(null);
          setLeadershipAssignments([]);

          setCurrentPage(current =>
            current === "dashboard" ||
            current === "leadership" ||
            current === "admin"
              ? "home"
              : current
          );
        }

      } catch (error) {
        console.error("Session verification error:", error);

        if (!mounted || currentRequest !== requestId) return;

        setMemberProfile(null);
        setAdminProfile(null);
        setLeadershipAssignments([]);

        setCurrentPage(current =>
          current === "dashboard" || current === "admin"
            ? "home"
            : current
        );
      }
    }

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setTimeout(() => {
          if (mounted) {
            verifySession(session);
          }
        }, 0);
      }
    );

    return () => {
      mounted = false;
      requestId++;
      subscription.unsubscribe();
    };
  }, []);

  // Route authenticated users to the correct dashboard.
  async function handleAuthenticated(profile) {
    try {
      const [
        adminResult,
        leadershipResult
      ] = await Promise.all([
        supabase.rpc("is_admin_or_super_admin"),

        supabase
          .from("leadership_assignments")
          .select(`
            id,
            user_id,
            position_id,
            academic_session,
            appointment_status,
            leadership_positions(position_name,council)
          `)
          .eq("user_id", profile.id)
          .eq("appointment_status", "active")
      ]);

      if (adminResult.error) throw adminResult.error;
      if (leadershipResult.error) throw leadershipResult.error;

      if (adminResult.data === true) {
        setAdminProfile(profile || {});
        setMemberProfile(null);
        setLeadershipAssignments([]);
        setCurrentPage("admin");
      } else {
        setAdminProfile(null);
        setMemberProfile(profile);

        const activeAssignments = leadershipResult.data || [];
        setLeadershipAssignments(activeAssignments);

        setCurrentPage(
          activeAssignments.length > 0
            ? "leadership"
            : "dashboard"
        );
      }
    } catch (error) {
      console.error("Account routing error:", error);
      alert("We could not verify your account access. Please sign in again.");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error);
    }

    setMemberProfile(null);
    setAdminProfile(null);
    setLeadershipAssignments([]);
    setCurrentPage("home");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // REGISTRATION PAGE
  if (currentPage === "register") {
    return (
      <Register
        onBack={goHome}
        onLogin={openLogin}
      />
    );
  }

  // LOGIN PAGE
  if (currentPage === "login") {
    return (
      <Login
        onBack={goHome}
        onRegister={openRegistration}
        onAuthenticated={handleAuthenticated}
        onApplicationRequired={() => {
          setCurrentPage("application");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    );
  }

  // MEMBERSHIP APPLICATION PAGE
  if (currentPage === "application") {
    return <Application onBack={openLogin} />;
  }

  // SUPER ADMIN DASHBOARD
  if (currentPage === "admin" && adminProfile) {
    return (
      <Admin
        adminProfile={adminProfile}
        onLogout={handleLogout}
      />
    );
  }

  // SHARED EXECUTIVE AND SENATE LEADERSHIP PORTAL
  if (currentPage === "leadership" && memberProfile) {
    return (
      <LeadershipPortal
        member={memberProfile}
        assignments={leadershipAssignments}
        onLogout={handleLogout}
      />
    );
  }

  // MEMBER DASHBOARD
  if (currentPage === "dashboard" && memberProfile) {
    return (
      <Dashboard
        member={memberProfile}
        onLogout={handleLogout}
      />
    );
  }

  // PUBLIC WEBSITE
  return (
    <div className="website">

      {/* NAVIGATION */}
      <header className="header">
        <div className="nav-container">

          <a href="#home" className="brand" onClick={closeMenu}>
            <div className="brand-logos">
              <img className="nakss-logo" src={nakssLogo} alt="NAKSS logo" />
              <img className="kwcoed-logo" src={kwcoedLogo} alt="KWCOED logo" />
            </div>
            <div>
              <h2>NAKSS <span>KWCOED</span></h2>
              <small>ILORIN CHAPTER</small>
            </div>
          </a>

          <button
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>

          <nav className={menuOpen ? "nav-links open" : "nav-links"}>
            <a href="#home" onClick={closeMenu}>Home</a>
            <a href="#about" onClick={closeMenu}>About Us</a>
            <a href="#mission" onClick={closeMenu}>Mission & Vision</a>
            <a href="#leadership" onClick={closeMenu}>Leadership</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>

            <div className="mobile-actions">
              <button onClick={() => {
                closeMenu();
                openLogin();
              }}>
                Member Login
              </button>

              <button
                className="mobile-register"
                onClick={openRegistration}
              >
                Join NAKSS
              </button>
            </div>
          </nav>

          <div className="nav-buttons">
            <button className="login-btn" onClick={openLogin}>
              Member Login
            </button>

            <button className="register-btn" onClick={openRegistration}>
              Join NAKSS
            </button>
          </div>

        </div>
      </header>

      {/* HERO */}
      <main>
        <section className="hero" id="home">
          <div className="hero-overlay"></div>

          <div className="hero-content">
            <div className="hero-tag">
              <span></span>
              OFFICIAL CHAPTER WEBSITE
            </div>

            <h1>
              United in Purpose.
              <br />
              Stronger Through <span>Unity.</span>
            </h1>

            <p>
              Welcome to the National Association of Kwara State
              Students, Kwara State College of Education, Ilorin
              Chapter. A community committed to student welfare,
              purposeful leadership, representation and progress.
            </p>

            <div className="hero-actions">
              <button
                className="primary-btn"
                onClick={openRegistration}
              >
                Become a Member <ArrowRight size={18} />
              </button>

              <a href="#about" className="secondary-btn">
                Discover Our Association
              </a>
            </div>

            <div className="hero-highlights">
              <div>
                <strong>UNITY</strong>
                <small>One united community</small>
              </div>
              <div>
                <strong>LEADERSHIP</strong>
                <small>Building future leaders</small>
              </div>
              <div>
                <strong>PROGRESS</strong>
                <small>Moving forward together</small>
              </div>
            </div>
          </div>

          <div className="hero-decoration"></div>
        </section>

        {/* IDENTITY STRIP */}
        <section className="identity-strip">
          <div className="identity-item">
            <div className="identity-logo nakss-mark">
              <img src={nakssLogo} alt="NAKSS official logo" />
            </div>
            <div>
              <h3>National Association of Kwara State Students</h3>
              <p>KWCOED, Ilorin Chapter</p>
            </div>
          </div>

          <div className="identity-divider"></div>

          <div className="identity-item">
            <div className="identity-logo school-mark">
              <img src={kwcoedLogo} alt="KWCOED official logo" />
            </div>
            <div>
              <h3>Kwara State College of Education</h3>
              <p>Ilorin, Kwara State, Nigeria</p>
            </div>
          </div>
        </section>

        {/* ABOUT */}
        <section className="about-section section" id="about">
          <div className="about-visual">
            <div className="visual-pattern"></div>
            <div className="visual-content">
              <span>OUR COMMUNITY</span>
              <h2>One Association.<br />One Vision.</h2>
              <p>
                Building a stronger community through unity,
                representation and responsible leadership.
              </p>
              <div className="visual-symbol">
                <Users size={38} />
              </div>
            </div>
          </div>

          <div className="about-content">
            <span className="section-label">WHO WE ARE</span>
            <h2>About Our Association</h2>
            <p>
              The National Association of Kwara State Students
              (NAKSS), KWCOED Ilorin Chapter, brings together
              students of Kwara State origin within the institution.
            </p>
            <p>
              Through effective representation, responsible
              leadership and collective participation, we work
              towards promoting the welfare, interests and
              development of our members.
            </p>

            <div className="about-points">
              <div><ShieldCheck /> Student representation and advocacy</div>
              <div><HeartHandshake /> Welfare and community development</div>
              <div><GraduationCap /> Educational support and empowerment</div>
            </div>
          </div>
        </section>

        {/* MOTTO */}
        <section className="motto-section">
          <div className="motto-inner">
            <span>OUR OFFICIAL MOTTO</span>
            <h2>Unity and Strength for Nationalism.</h2>
            <p>Standing together. Growing together. Achieving together.</p>
          </div>
        </section>

        {/* MISSION AND VISION */}
        <section className="values-section section" id="mission">
          <div className="section-heading">
            <span className="section-label">OUR PURPOSE</span>
            <h2>Driven by Purpose.<br />Guided by Vision.</h2>
            <p>
              Our commitment to building a united, progressive
              and empowered student community.
            </p>
          </div>

          <div className="values-grid">
            <article className="value-card">
              <div className="value-icon"><Target /></div>
              <span>01 / OUR MISSION</span>
              <h3>Our Mission</h3>
              <p>
                To promote the welfare, unity and interests of all
                Kwara State students through effective representation,
                quality leadership, educational support, advocacy,
                empowerment and the promotion of peace, justice
                and solidarity.
              </p>
            </article>

            <article className="value-card">
              <div className="value-icon"><Eye /></div>
              <span>02 / OUR VISION</span>
              <h3>Our Vision</h3>
              <p>
                To build a united, progressive and intellectually
                empowered community of Kwara State students,
                committed to academic excellence, leadership
                development, equal opportunities and the overall
                advancement of the association and society.
              </p>
            </article>

            <article className="value-card">
              <div className="value-icon"><Award /></div>
              <span>03 / OUR VALUES</span>
              <h3>Our Core Values</h3>
              <p>
                Unity, integrity, accountability, responsible
                leadership, mutual respect, equal opportunities
                and collective advancement.
              </p>
            </article>
          </div>
        </section>

        {/* LEADERSHIP */}
        <section className="leadership-section section" id="leadership">
          <div className="leadership-heading">
            <span className="section-label">OUR LEADERSHIP</span>
            <h2>Meet the People Who Serve.</h2>
            <p>
              Dedicated representatives committed to unity, accountability,
              effective leadership and the progress of NAKSS KWCOED.
            </p>
          </div>

          <div className="council-heading">
            <span>01</span>
            <div>
              <h3>Executive Council</h3>
              <p>Leadership, administration and service to members.</p>
            </div>
            <strong>14 MEMBERS</strong>
          </div>

          <div className="leaders-grid">
            {executiveCouncil.map((person, index) => {
              const photo = executivePhotos[
                `./assets/executives/${person.photo}`
              ];

              return (
                <article className="leader-card" key={person.position}>
                  <div className="leader-photo">
                    {photo ? (
                      <img src={photo} alt={person.name} />
                    ) : (
                      <span className="leader-initials">
                        {person.name
                          .split(" ")
                          .filter(Boolean)
                          .slice(0, 2)
                          .map(word => word[0])
                          .join("")
                          .toUpperCase()}
                      </span>
                    )}
                    <span className="leader-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="leader-info">
                    <h4>{person.name}</h4>
                    <p>{person.position}</p>
                    <span className="leader-council">
                      EXECUTIVE COUNCIL
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="council-heading senate-heading">
            <span>02</span>
            <div>
              <h3>Senate Council</h3>
              <p>Legislative representation, oversight and accountability.</p>
            </div>
            <strong>4 MEMBERS</strong>
          </div>

          <div className="leaders-grid senate-grid">
            {senateCouncil.map((person, index) => {
              const photo = executivePhotos[
                `./assets/executives/${person.photo}`
              ];

              return (
                <article className="leader-card" key={person.position}>
                  <div className="leader-photo">
                    {photo ? (
                      <img src={photo} alt={person.name} />
                    ) : (
                      <span className="leader-initials">
                        {person.name
                          .split(" ")
                          .filter(Boolean)
                          .slice(0, 2)
                          .map(word => word[0])
                          .join("")
                          .toUpperCase()}
                      </span>
                    )}
                    <span className="leader-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="leader-info">
                    <h4>{person.name}</h4>
                    <p>{person.position}</p>
                    <span className="leader-council">
                      SENATE COUNCIL
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* MEMBERSHIP */}
        <section className="membership-section section" id="membership">
          <div className="membership-box">
            <div className="membership-icon">
              <GraduationCap size={38} />
            </div>
            <span className="section-label">BECOME PART OF US</span>
            <h2>Your Association.<br />Your Voice. Your Community.</h2>
            <p>
              Be part of a united community working towards
              a stronger future for Kwara State students.
            </p>

            <div className="membership-actions">
              <button
                className="primary-btn"
                onClick={openRegistration}
              >
                Membership Registration <ArrowRight size={18} />
              </button>

              <button
                className="outline-btn"
                onClick={openLogin}
              >
                Member Login <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section className="contact-section" id="contact">
          <div>
            <span className="section-label">STAY CONNECTED</span>
            <h2>Let's Build a Stronger Community Together.</h2>
            <p>
              NAKSS KWCOED Ilorin Chapter — Unity and Strength
              for Nationalism.
            </p>
          </div>
          <a href="#home" className="back-top">
            Back to Top ↑
          </a>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-content">
          <div className="footer-brand">
            <div className="brand-logos">
              <img className="nakss-logo" src={nakssLogo} alt="NAKSS logo" />
              <img className="kwcoed-logo" src={kwcoedLogo} alt="KWCOED logo" />
            </div>
            <h3>NAKSS KWCOED</h3>
            <p>
              National Association of Kwara State Students,
              Kwara State College of Education, Ilorin Chapter.
            </p>
          </div>

          <div>
            <h4>Quick Links</h4>
            <a href="#home">Home</a>
            <a href="#about">About Us</a>
            <a href="#mission">Mission & Vision</a>
            <a href="#leadership">Leadership</a>
          </div>

          <div>
            <h4>Our Commitment</h4>
            <p>Unity and solidarity</p>
            <p>Student welfare</p>
            <p>Responsible leadership</p>
            <p>Academic empowerment</p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} NAKSS KWCOED Ilorin Chapter.
            All Rights Reserved.
          </p>
          <span>Unity and Strength for Nationalism.</span>
        </div>
      </footer>

    </div>
  );
}

export default App;
