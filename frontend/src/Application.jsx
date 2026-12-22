import { useEffect, useState } from "react";
import {
  ArrowLeft, ArrowRight, CheckCircle2, FileImage,
  LoaderCircle, ShieldCheck, UserRound, GraduationCap,
  MapPin, Phone, Mail, AlertCircle
} from "lucide-react";
import { supabase } from "./lib/supabase";
import nakssLogo from "./assets/nakss-logo.jpg";
import kwcoedLogo from "./assets/kwcoed-logo.jpg";
import "./Application.css";

export default function Application({ onBack }) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState(null);
  const [passport, setPassport] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    state_of_origin: "",
    lga: "",
    hometown: "",
    matric_number: "",
    department: "",
    course_of_study: "",
    nce_class: "",
    academic_session: ""
  });

  useEffect(() => {
    async function loadApplicant() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;

        if (!data.user) {
          throw new Error("Please sign in before completing your application.");
        }

        const currentUser = data.user;
        const metadata = currentUser.user_metadata || {};

        setUser(currentUser);

        setForm({
          full_name: metadata.full_name || "",
          email: currentUser.email || "",
          phone: metadata.phone || "",
          state_of_origin: metadata.state_of_origin || "",
          lga: metadata.lga || "",
          hometown: metadata.hometown || "",
          matric_number: metadata.matric_number || "",
          department: metadata.department || "",
          course_of_study: metadata.course_of_study || "",
          nce_class: metadata.nce_class || "",
          academic_session: metadata.academic_session || ""
        });
      } catch (err) {
        setError(err.message || "Unable to load your account.");
      } finally {
        setLoading(false);
      }
    }

    loadApplicant();
  }, []);

  function updateField(e) {
    const { name, value } = e.target;
    setForm(previous => ({ ...previous, [name]: value }));
  }

  function choosePassport(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");

    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowed.includes(file.type)) {
      setError("Please select a JPEG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Your passport photograph must not exceed 2MB.");
      e.target.value = "";
      return;
    }

    setPassport(file);
    setPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (submitting) return;

    if (!user) {
      setError("Your login session could not be verified. Please sign in again.");
      return;
    }

    if (!passport) {
      setError("Please upload your passport photograph.");
      return;
    }

    setSubmitting(true);
    setError("");

    let uploadedPath = null;

    try {
      const fileExtension = passport.name.split(".").pop().toLowerCase();
      const safeExtension = ["jpg", "jpeg", "png", "webp"].includes(fileExtension)
        ? fileExtension
        : "jpg";

      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${safeExtension}`;
      uploadedPath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("member-passports")
        .upload(uploadedPath, passport, {
          cacheControl: "3600",
          upsert: false,
          contentType: passport.type
        });

      if (uploadError) throw uploadError;

      const applicationData = {
        ...form,
        user_id: user.id,
        passport_url: uploadedPath,
        status: "pending"
      };

      const { error: insertError } = await supabase
        .from("membership_applications")
        .insert(applicationData);

      if (insertError) throw insertError;

      setSubmitted(true);
    } catch (err) {
      console.error("Application submission error:", err);

      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from("member-passports")
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error("Passport cleanup error:", cleanupError);
        }
      }

      setError(
        err.message || "Your application could not be submitted. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="application-loading">
        <LoaderCircle className="application-spinner" size={35} />
        <p>Preparing your membership application...</p>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="application-page">
        <section className="application-success">
          <CheckCircle2 size={65} />
          <span>APPLICATION SUBMITTED</span>
          <h1>Thank You!</h1>
          <p>
            Your NAKSS KWCOED membership application has been
            submitted successfully. It is now awaiting Admin review.
          </p>
          <div className="application-status">
            <strong>Application Status</strong>
            <span>Pending Review</span>
          </div>
          <button onClick={onBack}>
            Continue to Login <ArrowRight size={18} />
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="application-page">
      <header className="application-header">
        <button className="application-brand" onClick={onBack}>
          <span className="application-logos">
            <img src={nakssLogo} alt="NAKSS logo" />
            <img src={kwcoedLogo} alt="KWCOED logo" />
          </span>
          <span>
            <strong>NAKSS KWCOED</strong>
            <small>ILORIN CHAPTER</small>
          </span>
        </button>

        <button className="application-back" onClick={onBack}>
          <ArrowLeft size={17} /> Back
        </button>
      </header>

      <section className="application-container">
        <div className="application-heading">
          <span>MEMBERSHIP REGISTRATION</span>
          <h1>Complete Your Application</h1>
          <p>
            Review your information, upload your passport photograph
            and submit your application for verification.
          </p>
        </div>

        <div className="application-notice">
          <ShieldCheck size={21} />
          <p>
            Your account is authenticated. Your information will be
            submitted securely for NAKSS Admin review.
          </p>
        </div>

        {error && (
          <div className="application-error" role="alert">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        <form className="application-form" onSubmit={handleSubmit}>
          <div className="application-section-title">
            <UserRound size={20} />
            Personal Information
          </div>

          <div className="application-grid">
            <label>
              Full Name
              <input name="full_name" value={form.full_name} onChange={updateField} required />
            </label>
            <label>
              Email Address
              <input type="email" name="email" value={form.email} readOnly />
            </label>
            <label>
              Phone Number
              <input name="phone" value={form.phone} onChange={updateField} required />
            </label>
            <label>
              State of Origin
              <input name="state_of_origin" value={form.state_of_origin} onChange={updateField} required />
            </label>
            <label>
              Local Government Area
              <input name="lga" value={form.lga} onChange={updateField} required />
            </label>
            <label>
              Hometown
              <input name="hometown" value={form.hometown} onChange={updateField} required />
            </label>
          </div>

          <div className="application-section-title">
            <GraduationCap size={21} />
            Academic Information
          </div>

          <div className="application-grid">
            <label>
              Matriculation Number
              <input name="matric_number" value={form.matric_number} onChange={updateField} required />
            </label>
            <label>
              Department
              <input name="department" value={form.department} onChange={updateField} required />
            </label>
            <label>
              Course of Study
              <input name="course_of_study" value={form.course_of_study} onChange={updateField} required />
            </label>
            <label>
              NCE Class
              <select name="nce_class" value={form.nce_class} onChange={updateField} required>
                <option value="">Select class</option>
                <option>NCE I</option>
                <option>NCE II</option>
                <option>NCE III</option>
              </select>
            </label>
            <label>
              Academic Session
              <select name="academic_session" value={form.academic_session} onChange={updateField} required>
                <option value="">Select session</option>
                <option>2025/2026</option>
                <option>2026/2027</option>
                <option>2027/2028</option>
              </select>
            </label>
          </div>

          <div className="application-section-title">
            <FileImage size={21} />
            Passport Photograph
          </div>

          <label className="application-upload">
            {preview ? (
              <img src={preview} alt="Passport preview" />
            ) : (
              <FileImage size={42} />
            )}
            <strong>{passport ? passport.name : "Choose Passport Photograph"}</strong>
            <span>JPEG, PNG or WEBP · Maximum 2MB</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={choosePassport}
              required
            />
          </label>

          <button
            className="application-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <LoaderCircle className="application-spinner" size={19} />
                Submitting Application...
              </>
            ) : (
              <>
                Submit Membership Application
                <ArrowRight size={19} />
              </>
            )}
          </button>
        </form>

        <p className="application-footer">
          <ShieldCheck size={15} />
          Secure NAKSS KWCOED Membership Portal
        </p>
      </section>
    </main>
  );
}
