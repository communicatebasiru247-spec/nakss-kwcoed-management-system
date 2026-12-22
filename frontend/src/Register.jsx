
import { useState } from "react";
import {
  ArrowRight, UserRound, Mail, Phone, MapPin, Home,
  Building2, BookOpen, GraduationCap, CalendarDays,
  ImagePlus, LockKeyhole, Eye, EyeOff, Send, Users
} from "lucide-react";
import "./Register.css";

export default function Register({ onBack, onLogin }) {
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState("");

  function choosePhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Please select a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage("Passport photograph must not exceed 2MB.");
      return;
    }

    setMessage("");
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  function submitForm(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);

    if (data.get("password") !== data.get("confirmPassword")) {
      setMessage("Your passwords do not match.");
      return;
    }

    if (!photo) {
      setMessage("Please upload your passport photograph.");
      return;
    }

    setMessage(
      "Your form passed the initial checks. Actual application submission will be enabled after database integration. Nothing has been submitted or saved yet."
    );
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
        <button className="reg-brand" onClick={onBack}>
          <span className="reg-logo">N<span>K</span></span>
          <span>
            <strong>National Association<br />of Kwara State Students</strong>
            <small>Kwara State College of Education<br />Ilorin Chapter</small>
          </span>
        </button>

        <nav>
          <button onClick={onBack}>Home</button>
          <button onClick={onBack}>About</button>
          <button onClick={onBack}>Activities</button>
          <button onClick={onBack}>Contact</button>
          <button className="reg-nav-login" onClick={onLogin}>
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
                  <button type="button" onClick={() => setShowPassword(!showPassword)}>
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
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)}>
                    {showConfirm ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </Field>
            </div>

            <label className="reg-terms">
              <input type="checkbox" required />
              I agree to the terms and conditions of NAKSS KWCOED Ilorin Chapter.
            </label>

            {message && <div className="reg-message">{message}</div>}

            <button className="reg-submit" type="submit">
              <Send size={18} /> Register Now
            </button>

            <div className="reg-or">or</div>

            <button className="reg-existing" type="button" onClick={onLogin}>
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
