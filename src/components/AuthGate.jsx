
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { invalidate } from "../lib/cache";
import { SessionContext } from "../lib/contexts";
import "./AuthGate.css";

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);

  const [authLoading, setAuthLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [accessError, setAccessError] = useState("");
  const [accessCanRetry, setAccessCanRetry] = useState(false);
  const [profileAttempt, setProfileAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [passwordSetup, setPasswordSetup] = useState(() => {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return ["invite", "recovery"].includes(params.get("type"));
});

const [newPassword, setNewPassword] = useState("");
const [confirmPassword, setConfirmPassword] = useState("");
const [resetMessage, setResetMessage] = useState("");

  // 1. Restore existing session and listen for auth changes
  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
  if (!active) return;

  if (event === "PASSWORD_RECOVERY") {
    setPasswordSetup(true);
  }

  setSession(newSession);
  if (!newSession) {
    setProfile(null);
    setAccessError("");
    // Never leave one person's CRM data in memory for the next sign-in.
    invalidate();
  }
});

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;

      if (error) {
        setError(error.message);
      }

      setSession(data.session);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // 2. Check whether the authenticated user is an active team member.
  // Keyed on the user ID, not the session object: Supabase sends a new session
  // object every time the browser tab regains focus, and that must not rebuild the app.
  const userId = session?.user?.id;

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    // Whoever signs in next must never see the previous person's cached CRM data.
    invalidate();

    async function loadTeamProfile() {
      setAccessError("");
      setAccessCanRetry(false);

      const { data, error } = await supabase
        .from("pb_team_members")
        .select("user_id, full_name, role, department, is_active")
        .eq("user_id", userId)
        .maybeSingle();

      if (!active) return;

      if (error) {
        setAccessError("Unable to verify your team profile: " + error.message);
        setAccessCanRetry(true);
      } else if (!data) {
        setAccessError(
          "Your account is authenticated, but it is not registered in the Pinbirds team."
        );
      } else if (!data.is_active) {
        setAccessError("Your team account is currently inactive.");
      } else {
        setProfile(data);
      }
    }

    loadTeamProfile();

    return () => {
      active = false;
    };
  }, [userId, profileAttempt]);

  // 3. Login
  async function handleLogin(event) {
    event.preventDefault();

    setError("");
    setAccessError("");
    setSubmitting(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setError(error.message);
    }

    setSubmitting(false);
  }

  // Logout
async function handleLogout() {
  setError("");

  const { error } = await supabase.auth.signOut();

  if (error) {
    setError(error.message);
  }
}

  // 4. Logout
  async function handlePasswordSetupEmail() {
  setError("");
  setResetMessage("");

  if (!email.trim()) {
    setError("Enter the team member's email address first.");
    return;
  }

  setSubmitting(true);

  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim(),
    {
      redirectTo: window.location.origin,
    }
  );

  if (error) {
    setError(error.message);
  } else {
    setResetMessage("Password setup link sent. Check the email inbox.");
  }

  setSubmitting(false);
}

async function handleSetPassword(event) {
  event.preventDefault();
  setError("");

  if (newPassword.length < 8) {
    setError("Password must contain at least 8 characters.");
    return;
  }

  if (newPassword !== confirmPassword) {
    setError("Passwords do not match.");
    return;
  }

  setSubmitting(true);

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    setError(error.message);
  } else {
    setPasswordSetup(false);
    setNewPassword("");
    setConfirmPassword("");

    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );
  }

  setSubmitting(false);
}

  // 5. Loading screen
 if (authLoading) {
    return (
      <div className="auth-screen">
        <div className="auth-loading">
          <div className="auth-logo">P</div>
          <div className="auth-loader"></div>
          <p>Opening Command Center…</p>
        </div>
      </div>
    );
  }

  if (session && passwordSetup) {
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo">P</div>

        <span className="auth-eyebrow">
          Account setup
        </span>

        <h1>Create password<span>.</span></h1>

        <p className="auth-description">
          Set your password to access Pinbirds Command Center.
        </p>

        <form onSubmit={handleSetPassword} className="auth-form">
          <label>New password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={8}
            required
          />

          <label>Confirm password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            required
          />

          {error && <div className="auth-error">{error}</div>}

          <button
            type="submit"
            className="auth-button"
            disabled={submitting}
          >
            {submitting ? "Saving..." : "Set password"}
          </button>
        </form>
      </div>
    </div>
  );
}

const member = profile && profile.user_id === userId ? profile : null;

if (session && !member && !accessError) {
  return (
    <div className="auth-screen">
      <div className="auth-loading">
        <div className="auth-logo">P</div>
        <div className="auth-loader"></div>
        <p>Opening Command Center…</p>
      </div>
    </div>
  );
}
  // 6. Unauthorized user
  if (session && !member) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="auth-logo">P</div>
          <span className="auth-eyebrow">Access control</span>
          <h1>Access restricted<span>.</span></h1>
          <p className="auth-description">{accessError}</p>

          {accessCanRetry && (
            <button
              className="auth-button"
              onClick={() => setProfileAttempt((attempt) => attempt + 1)}
            >
              Try again
            </button>
          )}

          <button
            className={accessCanRetry ? "auth-button auth-button-secondary" : "auth-button"}
            onClick={handleLogout}
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  // 7. Login screen
  if (!session) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="auth-logo">P</div>

          <span className="auth-eyebrow">
            Pinbirds Digital team
          </span>

          <h1>Command Center<span>.</span></h1>

          <p className="auth-description">
            Sign in with your authorized team account.
          </p>

          <form onSubmit={handleLogin} className="auth-form">
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              placeholder="Enter your work email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />

            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />

            {error && (
              <div className="auth-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="auth-button"
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
            
            <button
                type="button"
                className="auth-link"
                onClick={handlePasswordSetupEmail}
                disabled={submitting}
                >
                Send password setup link
                </button>

                {resetMessage && (
                <div className="auth-success">
                    {resetMessage}
                </div>
                )}
          </form>

          <div className="auth-footer">
            For authorized team members only
          </div>
        </div>
      </div>
    );
  }

  // 8. Authorized user
  return (
    <SessionContext.Provider value={{ profile: member, signOut: handleLogout }}>
      {children}
    </SessionContext.Provider>
  );
}
