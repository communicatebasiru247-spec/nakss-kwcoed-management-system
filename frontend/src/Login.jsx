
import { useState } from "react";
import nakssLogo from "./assets/nakss-logo.jpg";
import kwcoedLogo from "./assets/kwcoed-logo.jpg";
import {
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  ArrowLeft,
  LoaderCircle,
  KeyRound
} from "lucide-react";

import { supabase } from "./lib/supabase";
import "./Login.css";

export default function Login({
  onBack,
  onRegister,
  onAuthenticated,
  onApplicationRequired
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");

  function notice(text, type = "error") {
    setMessage(text);
    setMessageType(type);
  }

  async function handleLogin(e) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    notice("");

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password
        });

      if (error) throw error;

      if (!data.session || !data.user) {
        throw new Error(
          "Login could not be completed. Please try again."
        );
      }

      const userId = data.user.id;

      // STEP 1: Check whether this account is Super Admin.
      const {
        data: isSuperAdmin,
        error: roleError
      } = await supabase.rpc("has_role", {
        required_role: "super_admin"
      });

      if (roleError) {
        console.error("Admin role verification error:", roleError);
        throw new Error(
          "Unable to verify your administrator access. Please try again."
        );
      }

      // Super Admin does not need a membership application.
      if (isSuperAdmin === true) {
        if (typeof onAuthenticated === "function") {
          onAuthenticated({
            id: userId,
            email: data.user.email
          });
        } else {
          throw new Error(
            "Administrator dashboard is not connected yet."
          );
        }

        return;
      }

      // STEP 2: Ordinary member membership verification.
      const {
        data: application,
        error: applicationError
      } = await supabase
        .from("membership_applications")
        .select("status, review_reason")
        .eq("user_id", userId)
        .maybeSingle();

      if (applicationError) {
        console.error(
          "Application verification error:",
          applicationError
        );

        throw new Error(
          "Membership verification error: " +
          applicationError.message
        );
      }

      if (!application) {
        if (typeof onApplicationRequired === "function") {
          onApplicationRequired();
        } else {
          notice(
            "Your membership application has not been completed. Please contact the administrator."
          );
        }
        return;
      }

      const status = application.status;

      if (status === "pending") {
        notice(
          "Welcome back! Your membership application is awaiting Admin review.",
          "success"
        );
        return;
      }

      if (status === "under_review") {
        notice(
          "Your membership application is currently under review. Please check again later.",
          "success"
        );
        return;
      }

      if (status === "rejected") {
        notice(
          `Your application was rejected. ${
            application.review_reason ||
            "Please contact the association administrator."
          }`
        );
        return;
      }

      if (status === "requires_correction") {
        notice(
          `Your application requires correction. ${
            application.review_reason ||
            "Please contact the administrator."
          }`
        );
        return;
      }

      if (status !== "approved") {
        notice(
          "Your membership application status could not be verified. Please contact the administrator."
        );
        return;
      }

      // STEP 3: Verify the approved member profile.
      const {
        data: profile,
        error: profileError
      } = await supabase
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
        .maybeSingle();

      if (profileError) {
        console.error(
          "Member profile verification error:",
          profileError
        );

        throw new Error(
          "Your application is approved, but we could not verify your member profile. Please try again."
        );
      }

      if (!profile) {
        notice(
          "Your application is approved, but your member profile has not been activated. Please contact the administrator.",
          "success"
        );
        return;
      }

      if (profile.account_status !== "active") {
        notice(
          "Your membership is approved, but your account is not yet active. Please contact the administrator.",
          "success"
        );
        return;
      }

      // STEP 4: Allow verified members into their dashboard.
      if (typeof onAuthenticated === "function") {
        onAuthenticated(profile);
      } else {
        notice(
          "Your account is verified, but the member portal is still being connected. Please try again shortly.",
          "success"
        );
      }

    } catch (error) {
      console.error("Login error:", error);

      let errorMessage =
        error.message || "Login failed. Please try again.";

      if (
        errorMessage.toLowerCase().includes("email not confirmed")
      ) {
        errorMessage =
          "Please verify your email address before logging in. Check your inbox for the verification link.";
      } else if (
        errorMessage.toLowerCase().includes(
          "invalid login credentials"
        )
      ) {
        errorMessage =
          "Incorrect email or password. Please check your details.";
      } else if (
        errorMessage.toLowerCase().includes("too many requests")
      ) {
        errorMessage =
          "Too many attempts. Please wait and try again.";
      }

      notice(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset() {
    if (!email.trim()) {
      notice(
        "Enter your email address first, then select Forgot Password."
      );
      return;
    }

    setResetLoading(true);
    notice("");

    try {
      const { error } =
        await supabase.auth.resetPasswordForEmail(
          email.trim().toLowerCase(),
          {
            redirectTo: `${window.location.origin}/`
          }
        );

      if (error) throw error;

      notice(
        "Password recovery instructions have been sent if an account exists with this email. Please check your inbox.",
        "success"
      );
    } catch (error) {
      notice(
        error.message ||
        "Unable to send password recovery email."
      );
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <main className="login-page">
      <header className="login-header">
        <button
          className="login-brand"
          onClick={onBack}
          type="button"
        >
          <span className="login-logo image-logo-pair">
            <img src={nakssLogo} alt="NAKSS logo" />
            <img src={kwcoedLogo} alt="KWCOED logo" />
          </span>

          <span>
            <strong>NAKSS KWCOED</strong>
            <small>ILORIN CHAPTER</small>
          </span>
        </button>

        <button
          className="login-home"
          onClick={onBack}
          type="button"
        >
          <ArrowLeft size={17} />
          Back to Website
        </button>
      </header>

      <section className="login-main">
        <div className="login-decoration">
          <div className="login-decoration-circle"></div>

          <ShieldCheck size={68} />

          <span>UNITY • SERVICE • ACCOUNTABILITY</span>

          <h2>
            Your Association.
            <br />
            Your Community.
          </h2>

          <p>
            Welcome to the official NAKSS KWCOED Ilorin Chapter
            membership portal.
          </p>

          <strong>
            Unity and Strength for Nationalism.
          </strong>
        </div>

        <div className="login-card">
          <div className="login-card-icon">
            <LockKeyhole size={28} />
          </div>

          <span className="login-eyebrow">
            MEMBER ACCESS
          </span>

          <h1>Welcome Back</h1>

          <p className="login-description">
            Sign in to access your NAKSS membership account.
          </p>

          <form onSubmit={handleLogin}>
            <label className="login-field">
              <span>Email Address</span>

              <div>
                <Mail size={19} />

                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            <label className="login-field">
              <span>Password</span>

              <div>
                <LockKeyhole size={19} />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="login-eye"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </label>

            <button
              type="button"
              className="login-forgot"
              onClick={handlePasswordReset}
              disabled={resetLoading}
            >
              <KeyRound size={15} />

              {resetLoading
                ? "Sending..."
                : "Forgot Password?"}
            </button>

            {message && (
              <div
                className={`login-message ${
                  messageType === "success" ? "success" : ""
                }`}
                role="status"
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={19}
                    className="login-spinner"
                  />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>

          <div className="login-divider">
            <span>OR</span>
          </div>

          <button
            className="login-register"
            onClick={onRegister}
            type="button"
          >
            New to NAKSS? <strong>Register Now</strong>
          </button>

          <div className="login-security">
            <ShieldCheck size={16} />
            Secure Membership Authentication
          </div>
        </div>
      </section>

      <footer className="login-footer">
        © {new Date().getFullYear()} NAKSS KWCOED Ilorin Chapter.
        All Rights Reserved.
      </footer>
    </main>
  );
}
