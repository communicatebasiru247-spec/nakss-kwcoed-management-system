
import { useState } from "react";
import nakssLogo from "./assets/nakss-logo.jpg";
import kwcoedLogo from "./assets/kwcoed-logo.jpg";
import {
  ArrowRight, UserRound, Mail, Phone, MapPin, Home,
  Building2, BookOpen, GraduationCap, CalendarDays,
  ImagePlus, LockKeyhole, Eye, EyeOff, Send, Users
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./Register.css";

export default function Register({ onBack, onLogin }) {
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");
  const [loading, setLoading] = useState(false);

  function showNotice(text, type = "error") {
    setMessage(text);
    setMessageType(type);
  }

  function choosePhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showNotice("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showNotice("Passport photograph must not exceed 2MB.");
      e.target.value = "";
      return;
    }

    setPhoto(file);
    setPreview(URL.createObjectURL(file));
    showNotice("");
  }

  async function submitForm(e) {
    e.preventDefault();

    if (loading) return;

    const form = e.currentTarget;
    const data = new FormData(form);

    const password = data.get("password");
    const confirmPassword = data.get("confirmPassword");

    if (password !== confirmPassword) {
      showNotice("Your passwords do not match.");
      return;
    }

    if (password.length < 8) {
      showNotice("Your password must contain at least 8 characters.");
      return;
    }

    if (!photo) {
      showNotice("Please upload your passport photograph.");
      return;
    }

    setLoading(true);
    showNotice("");

    try {
      const email = String(data.get("email")).trim().toLowerCase();

      const applicantDetails = {
        full_name: String(data.get("fullName")).trim(),
        phone: String(data.get("phone")).trim(),
        state_of_origin: String(data.get("state")).trim(),
        lga: String(data.get("lga")).trim(),
        hometown: String(data.get("hometown")).trim(),
        matric_number: String(data.get("matricNumber")).trim(),
        department: String(data.get("department")).trim(),
        course_of_study: String(data.get("course")).trim(),
        nce_class: String(data.get("nceClass")),
        academic_session: String(data.get("session"))
      };

      const { data: result, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: applicantDetails
        }
      });

      if (error) {
        throw error;
      }

      if (!result.user) {
        throw new Error("Account creation could not be confirmed. Please try again.");
      }

      if (result.session) {
        showNotice(
          "Your account has been created. Please continue to login to complete your membership application and upload your passport.",
          "success"
        );
      } else {
        showNotice(
          "Your registration account has been created successfully! Please check your email and click the verification link. After verification, log in to complete your membership application and upload your passport photograph.",
          "success"
        );
      }

      form.reset();
      setPhoto(null);

      if (preview) {
        URL.revokeObjectURL(preview);
        setPreview("");
      }
    } catch (error) {
      console.error("Registration error:", error);

      let errorMessage = error.message || "Registration failed. Please try again.";

      if (errorMessage.toLowerCase().includes("already registered")) {
        errorMessage = "An account with this email address already exists. Please log in instead.";
      } else if (errorMessage.toLowerCase().includes("rate limit")) {
        errorMessage = "Too many registration attempts. Please wait a little and try again.";
      }

      showNotice(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  function Field({ icon: Icon, label, children }) {
    return (
      <label className="reg-field">
        <Icon size={19} />
        <span>
          <small>{label} <b>*</b></small>
          {children}
        </span>
      </label>
    );
  }

  return (
    <main className="reg-page">
      <div className="reg-topbar">
        <span>📍 Kwara State College of Education, Ilorin</span>
        <span>✉ nakss.kwscoe@gmail.com</span>
      </div>

      <header className="reg-header">
        <button className="reg-brand" onClick={onBack} type="button">
          <span className="reg-logo image-logo-pair"><img src={nakssLogo} alt="NAKSS logo" /><img src={kwcoedLogo} alt="KWCOED logo" /></span>
          <span>
            <strong>National Association<br />of Kwara State Students</strong>
            <small>Kwara State College of Education<br />Ilorin Chapter</small>
          </span>
        </button>

        <nav>
          <button onClick={onBack} type="button">Home</button>
          <button onClick={onBack} type="button">About</button>
          <button onClick={onBack} type="button">Activities</button>
          <button onClick={onBack} type="button">Contact</button>
          <button className="reg-nav-login" onClick={onLogin} type="button">
            <Users size={16} /> Login
          </button>
        </nav>
      </header>

      <div className="reg-layout">
        <section className="reg-story">
          <div className="reg-welcome">
            <span className="reg-script">Welcome to</span>
            <h1>NAKSS<br /><em>KWCOED</em></h1>
            <strong className="reg-chapter">Ilorin Chapter</strong>
            <div className="reg-motto">
              “Unity and Strength<br />for Nationalism.”
            </div>
          </div>

          <article className="reg-info">
            <GraduationCap size={30} />
            <h2>Our Vision</h2>
            <p>
              To build a united, progressive and intellectually empowered
              community of Kwara State students, committed to academic
              excellence, leadership development, equal opportunities and
              the overall advancement of the association and society.
            </p>
          </article>

          <article className="reg-info">
            <Users size={30} />
            <h2>Our Mission</h2>
            <p>
              To promote the welfare, unity and interests of all Kwara
              State students through effective representation, quality
              leadership, educational support, advocacy, empowerment and
              the promotion of peace, justice and solidarity.
            </p>
          </article>

          <div className="reg-community">
            <Users size={38} />
            <h2>Together, We Build<br />A Greater NAKSS!</h2>
          </div>
        </section>

        <section className="reg-panel">
          <div className="reg-heading">
            <h2><UserRound /> Membership Registration</h2>
            <p>Join the NAKSS family and be part of a greater movement.</p>
          </div>

          <form onSubmit={submitForm}>
            <div className="reg-section-title">
              <UserRound /> Personal Information
            </div>

            <div className="reg-grid">
              <Field icon={UserRound} label="Full Name">
                <input name="fullName" placeholder="Enter full name" required />
              </Field>

              <Field icon={Mail} label="Email Address">
                <input type="email" name="email" placeholder="Email address" required />
              </Field>

              <Field icon={Phone} label="Phone Number">
                <input type="tel" name="phone" placeholder="Phone number" required />
              </Field>

              <Field icon={MapPin} label="State of Origin">
                <input name="state" placeholder="State of origin" required />
              </Field>

              <Field icon={Building2} label="L.G.A">
                <input name="lga" placeholder="Local Government Area" required />
              </Field>

              <Field icon={Home} label="Hometown">
                <input name="hometown" placeholder="Hometown" required />
              </Field>
            </div>

            <div className="reg-section-title">
              <GraduationCap /> Academic Information
            </div>

            <div className="reg-grid">
              <Field icon={Building2} label="Matriculation Number">
                <input name="matricNumber" placeholder="Matriculation number" required />
              </Field>

              <Field icon={BookOpen} label="Department">
                <input name="department" placeholder="Department" required />
              </Field>

              <Field icon={BookOpen} label="Course of Study">
                <input name="course" placeholder="Course of study" required />
              </Field>

              <Field icon={CalendarDays} label="NCE Class">
                <select name="nceClass" defaultValue="" required>
                  <option value="" disabled>Select class</option>
                  <option>NCE I</option>
                  <option>NCE II</option>
                  <option>NCE III</option>
                </select>
              </Field>

              <Field icon={CalendarDays} label="Academic Session">
                <select name="session" defaultValue="" required>
                  <option value="" disabled>Select session</option>
                  <option>2025/2026</option>
                  <option>2026/2027</option>
                  <option>2027/2028</option>
                </select>
              </Field>
            </div>

            <div className="reg-section-title">
              <ImagePlus /> Identification
            </div>

            <label className="reg-upload">
              {preview ? (
                <img src={preview} alt="Passport preview" />
              ) : (
                <ImagePlus size={42} />
              )}

              <strong>{photo ? photo.name : "Upload Passport Photograph *"}</strong>
              <span>JPEG, PNG or WEBP (Maximum: 2MB)</span>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={choosePhoto}
              />

              <small>Tap to choose photograph</small>
            </label>

            <div className="reg-section-title">
              <LockKeyhole /> Account Security
            </div>

            <div className="reg-grid">
              <Field icon={LockKeyhole} label="Password">
                <div className="reg-password">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    minLength="8"
                    placeholder="Minimum 8 characters"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </Field>

              <Field icon={LockKeyhole} label="Confirm Password">
                <div className="reg-password">
                  <input
                    type={showConfirm ? "text" : "password"}
                    name="confirmPassword"
                    minLength="8"
                    placeholder="Confirm password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirm ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </Field>
            </div>

            <label className="reg-terms">
              <input type="checkbox" required />
              I agree to the terms and conditions of NAKSS KWCOED Ilorin Chapter.
            </label>

            {message && (
              <div
                className={`reg-message ${messageType === "success" ? "success" : ""}`}
                role="status"
              >
                {message}
              </div>
            )}

            <button className="reg-submit" type="submit" disabled={loading}>
              <Send size={18} />
              {loading ? "Creating Account..." : "Register Now"}
            </button>

            <div className="reg-or">or</div>

            <button
              className="reg-existing"
              type="button"
              onClick={onLogin}
            >
              Already have an account? <strong>Login</strong>
              <ArrowRight size={16} />
            </button>
          </form>
        </section>
      </div>

      <footer className="reg-footer">
        <strong>NAKSS KWCOED — Ilorin Chapter</strong>
        <span>“Unity and Strength for Nationalism.”</span>
      </footer>
    </main>
  );
}
