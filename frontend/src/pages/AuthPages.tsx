import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import {
  completeFirebaseGoogleRedirect,
  isFirebaseConfigured,
  mapFirebaseErrorMessage,
  registerWithFirebaseEmail,
  sendFirebasePasswordReset,
  signInWithFirebaseEmail,
  signInWithFirebaseGoogle,
} from "../lib/firebase";

const AuthHeader: React.FC<{ backTo: string }> = ({ backTo }) => {
  const { theme, toggleTheme } = useEcoSync();
  return (
    <header className="w-full px-4 sm:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/90 dark:bg-dark-surface-container-low/90 backdrop-blur-md z-20">
      <div className="flex items-center gap-gutter-sm">
        <Link
          to={backTo}
          aria-label="Go back"
          className="inline-flex items-center gap-gutter-xs px-2.5 sm:px-gutter-sm py-1.5 min-h-[38px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high shrink-0"
        >
          <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_back</span>
          <span className="hidden sm:inline">Back</span>
        </Link>
        <Link to="/welcome" className="flex items-center gap-2 sm:gap-gutter-sm rounded-md min-w-0">
          <div className="rounded-md bg-light-surface-container-low px-2 py-1 border border-light-outline-variant dark:border-dark-outline-variant shrink-0">
            <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="h-6 sm:h-7 w-auto object-contain" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-headline text-title-md truncate">EcoSync Nexus</span>
            <span className="font-body text-[11px] sm:text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">Nexora Team</span>
          </div>
        </Link>
      </div>
      <div className="flex items-center gap-1.5 sm:gap-gutter-sm shrink-0">
        <span
          role="status"
          className="hidden sm:inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-light-primary dark:bg-dark-primary" aria-hidden="true" />
          <span>{isFirebaseConfigured ? "Firebase + Local Auth" : "Demo Auth"}</span>
        </span>
        <Link
          to="/overview"
          className="inline-flex items-center gap-1.5 px-3 sm:px-gutter-md py-2 min-h-[38px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm sm:text-label-md whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-body-lg text-emerald-green" aria-hidden="true">explore</span>
          <span className="hidden sm:inline">Explore Demo</span>
          <span className="sm:hidden">Demo</span>
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
        >
          <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
            {theme === "dark" ? "light_mode" : "dark_mode"}
          </span>
        </button>
      </div>
    </header>
  );
};

export const SplashPage: React.FC = () => {
  const [stageIdx, setStageIdx] = useState(0);
  const stages = [
    { label: "Initializing EcoSync Nexus" },
    { label: "Loading Energy Infrastructure" },
    { label: "Preparing Smart Devices & Analytics" },
    { label: "Preparing 3D Digital Twin · Ready" },
  ];

  useEffect(() => {
    const t = window.setInterval(() => setStageIdx((i) => Math.min(stages.length - 1, i + 1)), 550);
    return () => window.clearInterval(t);
  }, [stages.length]);

  const st = stages[stageIdx];

  return (
    <main className="min-h-screen flex flex-col items-center justify-between p-6 lg:p-gutter-xl bg-[#050B14] text-[#F4F8FF] relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(16,217,154,0.14),transparent_60%)]" />
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" viewBox="0 0 1200 800" fill="none" aria-hidden="true">
        <path d="M80 650 C320 520, 440 240, 600 400 C760 560, 920 260, 1140 160" stroke="#10D99A" strokeWidth="2" className="animate-energy-flow" />
        <path d="M120 180 C340 260, 480 460, 600 400 C740 330, 890 560, 1100 640" stroke="#00D9FF" strokeWidth="2" className="animate-energy-flow" />
      </svg>

      <div className="w-full flex items-center justify-between z-10 max-w-6xl">
        <span className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-full bg-[#091321] border border-emerald-green/40 text-emerald-green font-label text-label-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-green animate-ping" aria-hidden="true" />
          <span>Energy OS v5.0 · Live Mesh</span>
        </span>
        <Link to="/welcome" className="font-label text-label-md text-[#94A8C0] hover:text-emerald-green">
          Skip Intro →
        </Link>
      </div>

      <motion.section
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55 }}
        className="flex flex-col items-center text-center gap-gutter-xl z-10 max-w-lg w-full"
      >
        <div className="relative flex items-center justify-center w-44 h-44">
          <svg className="absolute inset-0 w-full h-full animate-spin-slow" viewBox="0 0 180 180" fill="none" aria-hidden="true">
            <circle cx="90" cy="90" r="82" stroke="#1E293B" strokeWidth="2" />
            <circle cx="90" cy="90" r="82" stroke="#10D99A" strokeWidth="3" strokeDasharray="110 380" strokeLinecap="round" />
            <circle cx="90" cy="90" r="70" stroke="#00D9FF" strokeWidth="2.5" strokeDasharray="70 350" strokeLinecap="round" />
          </svg>
          <div className="rounded-2xl bg-[#091321] p-gutter-md border border-emerald-green/40 shadow-2xl animate-pulse-ring">
            <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="h-16 w-auto object-contain" />
          </div>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <h1 className="font-headline text-display-lg bg-gradient-to-r from-[#F4F8FF] via-[#10D99A] to-[#00D9FF] bg-clip-text text-transparent">
            EcoSync Nexus
          </h1>
          <p className="font-body text-body-lg text-cyan-accent">“Intelligent Energy. Connected Everywhere.”</p>
        </div>

        <div className="w-full rounded-xl bg-[#091321]/90 border border-slate-800 p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-mono text-xs text-emerald-green">{st.label}</span>
            <span className="font-mono text-xs text-cyan-accent">Stage {stageIdx + 1}/{stages.length}</span>
          </div>
          <div className="flex items-center justify-between pt-gutter-xs">
            <span className="font-body text-body-sm text-[#94A8C0]">Three.js Twin · AI Engine Ready</span>
            <Link to="/welcome" className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md">
              <span>Launch Landing</span>
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_forward</span>
            </Link>
          </div>
        </div>
      </motion.section>

      <footer className="z-10 text-[#94A8C0] font-body text-body-sm">
        Developed by Nexora Team · Team Leader — Ranjeet Kumar
      </footer>
    </main>
  );
};

export const LoadingPage: React.FC = () => {
  const navigate = useNavigate();
  const [stage, setStage] = useState("Initializing EcoSync Nexus");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const stages = [
      "Loading Energy Infrastructure",
      "Preparing Smart Devices",
      "Loading Energy Analytics",
      "Preparing Digital Twin",
    ];
    let idx = 0;
    const t = window.setInterval(() => {
      if (idx < stages.length) setStage(stages[idx++]);
    }, 350);

    apiFetch("/api/health")
      .catch(() => null)
      .finally(() => {
        if (!active) return;
        window.clearInterval(t);
        setStage("Ready");
        setReady(true);
      });
    return () => {
      active = false;
      window.clearInterval(t);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#050B14] text-[#F4F8FF]">
      <AuthHeader backTo="/welcome" />
      <main className="flex-1 p-6 flex items-center justify-center">
        <section className="w-full max-w-2xl rounded-xl bg-[#091321] border border-slate-800 p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full border-2 border-emerald-green border-t-cyan-accent animate-spin flex items-center justify-center shrink-0" />
              <div>
                <h1 className="font-headline text-headline-md">Preparing Command Workspace</h1>
                <p className="font-mono text-xs text-cyan-accent">{stage}</p>
              </div>
            </div>
            <span className="font-mono text-mono-sm text-emerald-green">{ready ? "16/16 Nodes Ready" : "Syncing..."}</span>
          </div>

          <div className="grid grid-cols-3 gap-gutter-sm">
            {["Solar PV", "BESS Storage", "Smart Grid"].map((lbl) => (
              <div key={lbl} className="h-20 rounded-lg bg-[#101C2C] border border-slate-800 p-3 flex flex-col justify-between">
                <span className="text-[11px] text-[#94A8C0]">{lbl}</span>
                <span className={`h-2 rounded-full ${ready ? "bg-emerald-green" : "bg-slate-700 animate-pulse"}`} />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate("/overview")}
            className="self-end inline-flex items-center gap-2 px-gutter-xl py-3 min-h-[48px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-lg"
          >
            <span>Enter Command Overview</span>
            <span className="material-symbols-outlined text-body-lg">arrow_forward</span>
          </button>
        </section>
      </main>
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const { applyAuthSession } = useAuth();
  const { pushToast } = useEcoSync();
  const navigate = useNavigate();
  const [email, setEmail] = useState("ranjeet.kumar@nexora.energy");
  const [password, setPassword] = useState("EcoSync#2026");
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    completeFirebaseGoogleRedirect()
      .then(async (fbUser) => {
        if (!active || !fbUser) return;
        const res = await apiFetch<{ access_token: string; user: { full_name: string } }>("/api/auth/firebase-exchange", {
          method: "POST",
          body: JSON.stringify({
            email: fbUser.email,
            full_name: fbUser.full_name,
            firebase_uid: fbUser.uid,
          }),
        });
        await applyAuthSession(res.access_token);
        navigate("/login-success", { state: { name: res.user.full_name } });
      })
      .catch((err) => {
        if (active) setErrorMsg(mapFirebaseErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [applyAuthSession, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.includes("@")) {
      setErrorMsg("Enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      if (isFirebaseConfigured) {
        try {
          const fbUser = await signInWithFirebaseEmail(email, password, remember);
          if (fbUser) {
            const res = await apiFetch<{ access_token: string; user: { full_name: string } }>("/api/auth/firebase-exchange", {
              method: "POST",
              body: JSON.stringify({
                email: fbUser.email,
                full_name: fbUser.full_name,
                firebase_uid: fbUser.uid,
              }),
            });
            await applyAuthSession(res.access_token);
            navigate("/login-success", { state: { name: res.user.full_name } });
            return;
          }
        } catch (fbErr) {
          // Allow demo credentials fallback if user hasn't provisioned demo account in Firebase project yet
          if (email.toLowerCase() !== "ranjeet.kumar@nexora.energy") {
            throw new Error(mapFirebaseErrorMessage(fbErr));
          }
        }
      }

      const res = await apiFetch<{ access_token: string; user: { full_name: string } }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, remember_me: remember }),
      });
      await applyAuthSession(res.access_token);
      navigate("/login-success", { state: { name: res.user.full_name } });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      if (isFirebaseConfigured) {
        const fbUser = await signInWithFirebaseGoogle(remember);
        if (fbUser?.redirected) return;
        if (fbUser) {
          const res = await apiFetch<{ access_token: string; user: { full_name: string } }>("/api/auth/firebase-exchange", {
            method: "POST",
            body: JSON.stringify({
              email: fbUser.email,
              full_name: fbUser.full_name,
              firebase_uid: fbUser.uid,
            }),
          });
          await applyAuthSession(res.access_token);
          navigate("/login-success", { state: { name: res.user.full_name } });
          return;
        }
      }

      // Demo OAuth exchange when Firebase Web keys are not provisioned in Vercel env
      const res = await apiFetch<{ access_token: string; user: { full_name: string } }>("/api/auth/firebase-exchange", {
        method: "POST",
        body: JSON.stringify({
          email: "ranjeet.kumar@nexora.energy",
          full_name: "Ranjeet Kumar",
          firebase_uid: "demo-google-oauth",
        }),
      });
      await applyAuthSession(res.access_token);
      pushToast("Signed in via EcoSync Demo Google OAuth", "success");
      navigate("/login-success", { state: { name: res.user.full_name } });
    } catch (err) {
      setErrorMsg(mapFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <AuthHeader backTo="/welcome" />
      <main className="flex-1 p-4 sm:p-gutter-xl flex items-center justify-center">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <section className="hidden lg:flex lg:col-span-6 relative rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex-col justify-between overflow-hidden min-h-[540px]">
            <div className="flex flex-col gap-gutter-sm z-10">
              <span className="inline-flex items-center self-start px-gutter-sm py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
                Community Microgrid · Live
              </span>
              <h2 className="font-headline text-headline-lg text-balance">
                Intelligent Energy.
                <br />
                Connected Everywhere.
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
                Monitor 16 IoT nodes, forecast electricity bills, and balance renewable loads across your microgrid.
              </p>
            </div>
            <div className="relative rounded-lg overflow-hidden my-gutter-md">
              <img src="/assets/microgrid-twin.png" alt="3D smart city renewable energy infrastructure" className="w-full h-64 object-cover" />
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 600 260" fill="none" aria-hidden="true">
                <path d="M40 190 C180 90, 340 210, 560 80" stroke="#10B981" strokeWidth="2.5" className="animate-energy-flow" />
                <path d="M60 80 C220 180, 420 60, 540 190" stroke="#06D6F5" strokeWidth="2" className="animate-energy-flow" />
              </svg>
            </div>
            <div className="flex items-center justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant text-body-sm">
              <span>Nexora Team · Ranjeet Kumar</span>
              <span className="font-mono text-emerald-green">99.98% Uptime</span>
            </div>
          </section>

          <section className="lg:col-span-6 rounded-xl bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div>
                <h1 className="font-headline text-headline-lg">Welcome Back</h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Sign in to your EcoSync Nexus command workspace.
                </p>
              </div>
              <span className="px-gutter-sm py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm">
                Demo Ready
              </span>
            </div>

            {errorMsg && (
              <div role="alert" className="rounded-md p-gutter-md border border-error bg-error/10 text-error flex items-center gap-gutter-sm text-body-sm">
                <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-email" className="font-label text-label-md">Email address</label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-3 text-body-md focus:border-dark-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="font-label text-label-md">Password</label>
                  <Link to="/forgot-password" className="font-label text-label-sm text-cyan-accent hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPass ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-3 pr-12 text-body-md focus:border-dark-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label="Show or hide password"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                      {showPass ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="rounded-sm accent-emerald-green" />
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Remember me for 30 days
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60"
              >
                <span>{loading ? "Authenticating Node..." : "Sign In"}</span>
              </button>

              {isFirebaseConfigured ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 min-h-[48px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">account_circle</span>
                  <span>Continue with Google</span>
                </button>
              ) : (
                <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-wrap items-center justify-between gap-2">
                  <span>Live Google OAuth unavailable (Firebase web credentials not configured in env).</span>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleSignIn}
                    className="font-label text-cyan-accent hover:underline"
                  >
                    Enter Demo Operator →
                  </button>
                </div>
              )}
            </form>

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <Link to="/register" className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                New to EcoSync? <span className="font-label text-emerald-green">Create account</span>
              </Link>
              <Link to="/overview" className="font-label text-label-sm text-cyan-accent hover:underline">
                Explore Demo →
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { applyAuthSession } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agreed, setAgreed] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const score =
    (password.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(password) ? 1 : 0) +
    (/[0-9]/.test(password) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(password) || password.length >= 12 ? 1 : 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (fullName.trim().length < 2) {
      setErrorMsg("Full name must be at least 2 characters.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    if (!agreed) {
      setErrorMsg("Please accept the Terms of Service.");
      return;
    }
    setLoading(true);
    try {
      if (isFirebaseConfigured) {
        const fbUser = await registerWithFirebaseEmail(email, password, fullName);
        if (fbUser) {
          const res = await apiFetch<{ access_token: string; user: { full_name: string } }>("/api/auth/firebase-exchange", {
            method: "POST",
            body: JSON.stringify({
              email: fbUser.email,
              full_name: fullName.trim() || fbUser.full_name,
              firebase_uid: fbUser.uid,
            }),
          });
          await applyAuthSession(res.access_token);
          navigate("/login-success", { state: { name: res.user.full_name } });
          return;
        }
      }
      const res = await apiFetch<{ email: string; demo_otp_preview: string }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
      navigate("/verify-email", { state: { email: res.email, demoOtp: res.demo_otp_preview } });
    } catch (err) {
      setErrorMsg(mapFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <AuthHeader backTo="/login" />
      <main className="flex-1 p-4 sm:p-gutter-xl flex items-center justify-center">
        <section className="w-full max-w-xl rounded-xl bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-emerald-green">STEP 1 OF 2 · ACCOUNT SETUP</span>
            <h1 className="font-headline text-headline-lg">Create Your EcoSync Account</h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Connect your home, commercial facility, or community microgrid.
            </p>
          </div>

          {errorMsg && (
            <div role="alert" className="rounded-md p-gutter-md border border-error bg-error/10 text-error text-body-sm">
              {errorMsg}
            </div>
          )}

          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-name" className="font-label text-label-md">Full name</label>
              <input
                id="signup-name"
                type="text"
                required
                placeholder="Ranjeet Kumar"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-3 text-body-md"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-email" className="font-label text-label-md">Email address</label>
              <input
                id="signup-email"
                type="email"
                required
                placeholder="operator@company.energy"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-3 text-body-md"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="signup-pass" className="font-label text-label-md">Password</label>
                <input
                  id="signup-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-3 text-body-md"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="signup-confirm" className="font-label text-label-md">Confirm password</label>
                <input
                  id="signup-confirm"
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-3 text-body-md"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md border border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Password strength</span>
                <span className={`font-label text-label-sm ${score >= 3 ? "text-emerald-green" : "text-warning"}`}>
                  {score >= 4 ? "Strong (100%)" : score >= 2 ? "Good" : "Weak"}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((bar) => (
                  <div
                    key={bar}
                    className={`h-1.5 rounded-full ${
                      score >= bar ? "bg-emerald-green" : "bg-light-surface-container-high dark:bg-dark-surface-container-high"
                    }`}
                  />
                ))}
              </div>
            </div>

            <label className="inline-flex items-start gap-gutter-sm cursor-pointer">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 rounded-sm accent-emerald-green" />
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                I agree to the EcoSync Nexus Terms of Service and Privacy Policy.
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90"
            >
              <span>{loading ? "Creating Account..." : "Create Account"}</span>
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_forward</span>
            </button>
          </form>

          <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
            <Link to="/login" className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Already have an account? <span className="font-label text-emerald-green">Sign In</span>
            </Link>
            <Link to="/overview" className="font-label text-label-sm text-cyan-accent hover:underline">
              Explore Demo
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
};

export const VerifyEmailPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { applyAuthSession } = useAuth();
  const stateData = (location.state || {}) as { email?: string; demoOtp?: string };

  const [email, setEmail] = useState(stateData.email || "ranjeet.kumar@nexora.energy");
  const [demoOtp, setDemoOtp] = useState(stateData.demoOtp || "");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(42);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const t = window.setInterval(() => setCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, []);

  const handleDigit = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, "").slice(-1);
    setDigits((prev) => prev.map((d, i) => (i === idx ? clean : d)));
    if (clean && idx < 5) refs.current[idx + 1]?.focus();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const code = digits.join("");
    if (code.length !== 6) {
      setErrorMsg("Enter the full 6-digit verification code.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ access_token: string; user: { full_name: string } }>("/api/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ email, code }),
      });
      await applyAuthSession(res.access_token);
      navigate("/login-success", { state: { name: res.user.full_name } });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ demo_otp_preview: string }>("/api/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setDemoOtp(res.demo_otp_preview);
      setCountdown(42);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to resend OTP.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <AuthHeader backTo="/register" />
      <main className="flex-1 p-4 sm:p-gutter-xl flex items-center justify-center">
        <section className="w-full max-w-lg rounded-xl bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-lg">
          <div className="w-20 h-20 rounded-full bg-light-primary-container dark:bg-dark-primary-container flex items-center justify-center animate-pulse-ring">
            <span className="material-symbols-outlined text-display-lg text-emerald-green" aria-hidden="true">mark_email_read</span>
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg">Verify Your Email</h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Enter the 6-digit verification code sent to <span className="font-label text-light-on-surface dark:text-dark-on-surface">{email}</span>.
            </p>
          </div>

          {!stateData.email && (
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Account email"
              className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-sm"
            />
          )}

          {demoOtp && (
            <div className="w-full rounded-md p-2.5 bg-dark-primary-container/60 border border-emerald-green/40 font-mono text-mono-sm text-emerald-green flex items-center justify-between">
              <span>Demo OTP Code: {demoOtp}</span>
              <button
                type="button"
                onClick={() => setDigits(demoOtp.split("").slice(0, 6))}
                className="underline text-label-sm"
              >
                Auto-fill
              </button>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="w-full rounded-md p-gutter-sm border border-error bg-error/10 text-error text-body-sm">
              {errorMsg}
            </div>
          )}

          <form className="w-full flex flex-col gap-gutter-lg" onSubmit={handleVerify}>
            <div className="grid grid-cols-6 gap-gutter-sm">
              {digits.map((d, idx) => (
                <input
                  key={idx}
                  ref={(el) => { refs.current[idx] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(e) => handleDigit(idx, e.target.value)}
                  aria-label={`Digit ${idx + 1}`}
                  className="h-12 text-center font-mono text-title-lg rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus:border-dark-primary focus:outline-none"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              <span>{loading ? "Verifying..." : "Verify Email"}</span>
            </button>
          </form>

          <div className="flex items-center justify-center gap-gutter-sm text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {countdown > 0 ? (
              <span>
                Resend code in <span className="font-mono text-cyan-accent">00:{countdown < 10 ? `0${countdown}` : countdown}</span>
              </span>
            ) : (
              <button type="button" onClick={handleResend} className="text-emerald-green font-label hover:underline">
                Resend verification code
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("ranjeet.kumar@nexora.energy");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      if (isFirebaseConfigured) {
        await sendFirebasePasswordReset(email);
      }
      const res = await apiFetch<{ demo_reset_code: string | null }>("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      navigate("/reset-password", { state: { email, demoCode: res.demo_reset_code || "" } });
    } catch (err) {
      setErrorMsg(mapFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <AuthHeader backTo="/login" />
      <main className="flex-1 p-4 sm:p-gutter-xl flex items-center justify-center">
        <section className="w-full max-w-lg rounded-xl bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-cyan-accent">ACCOUNT RECOVERY</span>
            <h1 className="font-headline text-headline-lg">Forgot Password</h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Enter your registered email to receive a single-use 6-digit recovery code.
            </p>
          </div>
          {errorMsg && <div role="alert" className="p-3 rounded-md border border-error bg-error/10 text-error text-body-sm">{errorMsg}</div>}
          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
            <label className="flex flex-col gap-1.5 font-label text-label-md">
              <span>Email address</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-3 text-body-md"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              {loading ? "Issuing Recovery Code..." : "Send Recovery Code"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const location = useLocation();
  const stateData = (location.state || {}) as { email?: string; demoCode?: string };
  const [email, setEmail] = useState(stateData.email || "ranjeet.kumar@nexora.energy");
  const [code, setCode] = useState(stateData.demoCode || "");
  const [newPass, setNewPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [updated, setUpdated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPass.length < 8) {
      setErrorMsg("New password must be at least 8 characters.");
      return;
    }
    if (newPass !== confirm) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, code, new_password: newPass }),
      });
      setUpdated(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Password reset failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <AuthHeader backTo="/forgot-password" />
      <main className="flex-1 p-4 sm:p-gutter-xl flex items-center justify-center">
        <section className="w-full max-w-lg rounded-xl bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-cyan-accent">CREDENTIAL RECOVERY</span>
            <h1 className="font-headline text-headline-lg">Set New Password</h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Choose a strong password to protect your EcoSync Nexus microgrid controls.
            </p>
          </div>

          {stateData.demoCode && (
            <div className="rounded-md p-2.5 bg-dark-primary-container/60 border border-emerald-green/40 font-mono text-mono-sm text-emerald-green">
              Demo Recovery Code: {stateData.demoCode}
            </div>
          )}

          {updated && (
            <div className="rounded-md bg-success/10 border border-success p-gutter-md flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm text-success">
                <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">verified</span>
                <span className="font-label text-label-md">Password updated!</span>
              </div>
              <Link to="/login" className="font-label text-label-sm text-emerald-green hover:underline">
                Sign In →
              </Link>
            </div>
          )}

          {errorMsg && <div role="alert" className="p-3 rounded-md border border-error bg-error/10 text-error text-body-sm">{errorMsg}</div>}

          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Account email" className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-sm" />
            <input type="text" required maxLength={6} placeholder="6-digit recovery code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="6-digit recovery code" className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 font-mono text-body-md" />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reset-new" className="font-label text-label-md">New password</label>
              <input id="reset-new" type="password" required value={newPass} onChange={(e) => setNewPass(e.target.value)} className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-3 text-body-md" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reset-confirm" className="font-label text-label-md">Confirm new password</label>
              <input id="reset-confirm" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className="w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-3 text-body-md" />
            </div>
            <button type="submit" disabled={loading} className="w-full py-3 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};

export const LoginSuccessPage: React.FC = () => {
  const location = useLocation();
  const { user } = useAuth();
  const displayName = ((location.state as { name?: string } | null)?.name) || user?.full_name || "Ranjeet Kumar";

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <AuthHeader backTo="/login" />
      <main className="flex-1 p-4 sm:p-gutter-xl flex items-center justify-center">
        <section className="w-full max-w-2xl rounded-xl bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-lg">
          <div className="w-20 h-20 rounded-full bg-light-primary-container dark:bg-dark-primary-container flex items-center justify-center">
            <svg className="w-10 h-10" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <path d="M10 21 L17 28 L31 13" stroke="#10B981" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="animate-check-draw" />
            </svg>
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg">Welcome Back, {displayName}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Nexora Team · Community Microgrid Workspace authenticated. Preparing live telemetry...
            </p>
          </div>

          <div className="w-full rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm text-left">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-emerald-green">Loading Dashboard Modules...</span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">16/16 Nodes</span>
            </div>
            <div className="grid grid-cols-3 gap-gutter-sm animate-pulse">
              <div className="h-14 rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high" />
              <div className="h-14 rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high" />
              <div className="h-14 rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high" />
            </div>
            <div className="h-24 rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high animate-pulse" />
          </div>

          <Link
            to="/overview"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90"
          >
            <span>Enter EcoSync Dashboard</span>
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_forward</span>
          </Link>
        </section>
      </main>
    </div>
  );
};

export const LogoutPage: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    logout().finally(() => {
      const t = window.setTimeout(() => navigate("/login", { replace: true }), 400);
      return () => window.clearTimeout(t);
    });
  }, [logout, navigate]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface p-6">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-8 text-center flex flex-col gap-3">
        <span className="material-symbols-outlined text-display-lg text-emerald-green mx-auto">logout</span>
        <h1 className="font-headline text-headline-md">Signing Out Safely</h1>
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Revoking active session token and returning to Login...
        </p>
      </div>
    </main>
  );
};
