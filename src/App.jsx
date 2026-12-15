import { useEffect, useState } from "react";
import { Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import LeadsPage from "./leads/LeadsPage.jsx";
import SettingsPage from "./settings/SettingsPage.jsx";
import DashboardPage from "./dashboard/DashboardPage.jsx";
import { AppProvider, useApp } from "./store/AppContext.jsx";
import { Icon } from "./dashboard/Icon.jsx";
import WorkspaceSidebar from "./site/WorkspaceSidebar.jsx";
import { cloud } from "./cloud.js";
import HomePage, { SignInButton, SiteBrand } from "./site/HomePage.jsx";
import useAccess from "./access/useAccess.js";
import AccessAdmin from "./access/AccessAdmin.jsx";
import { accessDate, REQUEST_ACCESS, RENEW_ACCESS } from "./access/access.js";
import "./access/access.css";

const workspacePath = (pathname) => pathname.startsWith("/demo") ? "/demo" : "/app";

export default function App() {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(Boolean(cloud));
  const location = useLocation();
  useEffect(() => {
    if (!cloud) return;
    const { data } = cloud.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setChecking(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [location.pathname]);
  const user = session?.user;
  const allowed = user && !user.is_anonymous;
  return <>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/auth/callback" element={checking ? <Gate title="Finishing sign-in…" /> : <Navigate to={allowed ? "/app/dashboard" : "/app?signin=failed"} replace />} />
      <Route path="/demo/*" element={<AppProvider key="demo" demo><Workspace demo user={null} /></AppProvider>} />
      <Route path="/app/*" element={checking ? <Gate title="Opening LeadCRM…" /> : allowed
      ? <AccountWorkspace key={user.id} user={user} />
      : <Gate title="Open your workspace">
          <p className="crm-gate-description">Use the Google account that was approved for LeadCRM.</p>
          {new URLSearchParams(location.search).has("signin") && <p className="inline-error" role="alert">Google sign-in didn’t finish. Please try again.</p>}
          <div className="crm-gate-buttons"><SignInButton /><a className="secondary icon-button" href={REQUEST_ACCESS}>Request access</a></div>
        </Gate>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <Analytics />
  </>;
}

function Gate({ title, children }) {
  return <div className="site gate"><div><SiteBrand /><h1>{title}</h1><div className="gate-actions">{children}</div></div></div>;
}

function AccountWorkspace({ user }) {
  const { access, failed, reload } = useAccess();
  const [signOutFailed, setSignOutFailed] = useState(false);
  async function signOut() {
    try {
      const { error } = await cloud.auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch { setSignOutFailed(true); }
  }
  if (failed) return <Gate title="Couldn’t check access">
    <p className="crm-gate-description">Try again before opening your workspace.</p>
    <div className="crm-gate-buttons"><button className="primary" onClick={reload}>Try again</button><button className="secondary" onClick={signOut}>Sign out</button></div>
    {signOutFailed && <p className="inline-error" role="alert">Could not sign out. Try again.</p>}
  </Gate>;
  if (!access) return <Gate title="Checking workspace access…" />;
  if (access.state === "uninvited") return <Gate title="An invitation is required">
    <p className="crm-gate-description">This Google account isn’t approved for a LeadCRM workspace. Request access or sign out to use a different account.</p>
    <div className="crm-gate-buttons"><a className="primary icon-button" href={REQUEST_ACCESS}>Request access</a><button className="secondary" onClick={signOut}>Sign out</button></div>
    {signOutFailed && <p className="inline-error" role="alert">Could not sign out. Try again.</p>}
  </Gate>;
  return <AppProvider key={user.id} user={user} canWrite={access.state !== "expired"}>
    <Workspace user={user} access={access} />
  </AppProvider>;
}

function Workspace({ demo = false, user, access }) {
  const { pathname, search } = useLocation();
  const { state, error, reload, ready, saving } = useApp();
  const [signOutError, setSignOutError] = useState(false);
  const [compact, setCompact] = useState(() => {
    try { return localStorage.getItem("leadcrm:compact-sidebar") === "true"; } catch { return false; }
  });
  function toggleSidebar() {
    const next = !compact;
    setCompact(next);
    try { localStorage.setItem("leadcrm:compact-sidebar", String(next)); } catch { /* Browsers can block storage. */ }
  }
  const base = workspacePath(pathname);
  const workspaceName = state?.settings?.preferences?.workspaceName?.trim() || (demo ? "Demo workspace" : "LeadCRM workspace");
  async function signOut() {
    setSignOutError(false);
    const { error } = await cloud.auth.signOut({ scope: "local" });
    if (error) { setSignOutError(true); throw error; }
  }
  const isLeads = pathname === base + "/leads";
  const isDue = isLeads && new URLSearchParams(search).get("view") === "due";
  const activeNav = isDue ? "due" : isLeads ? "leads" : pathname.startsWith(base + "/settings") ? "settings" : "dashboard";
  const currentPage = isDue ? "Due now" : isLeads ? "Leads" : activeNav === "settings" ? (pathname.endsWith("/access") ? "Invites & access" : "Settings") : "Dashboard";
  return <>
    <a className="skip-link" href="#workspace" onClick={(event) => {
      event.preventDefault(); document.getElementById("workspace")?.focus();
    }}>Skip to content</a>
    <div className="app crm-app" data-sidebar={compact ? "compact" : "expanded"}>
      <WorkspaceSidebar base={base} activeNav={activeNav} compact={compact} toggle={toggleSidebar}
        workspaceName={workspaceName} demo={demo} leads={state?.leads} />
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb"><Link to="/" className="crm-back-home">Home</Link><Icon name="chevron" size={14} /><span>{currentPage}</span></div>
          <div className="topbar-actions">
            <span className="local-label" role="status"><span /> {demo ? "Demo mode" : access?.state === "expired" ? "Read-only" : saving ? "Saving…" : "Private workspace"}</span>
            {user && <button className="secondary signout" onClick={() => { signOut().catch(() => {}); }}>Sign out</button>}
          </div>
        </header>
        <main className="main" id="workspace" tabIndex={-1}>
          {access?.ends_at && <div className={"crm-access-banner " + access.state}>
            <div><strong>{access.state === "expired" ? "Access ended" : "Editing access"}</strong> <span>{accessDate(access.ends_at)}</span>
            {access.state === "expired" && <p>You can still view your leads and export a backup in Settings.</p>}</div>
            <a href={RENEW_ACCESS} className="secondary icon-button">{access.state === "expired" ? "Request renewal" : "Ask about renewal"}</a>
          </div>}
          {signOutError && <div role="alert" className="workspace-error">Could not sign out. Please try again.</div>}
          {error && <div role="alert" className="workspace-error">{error} <button className="secondary" onClick={reload} disabled={saving}>Reload saved data</button></div>}
          {!ready && !error && <p role="status" className="workspace-loading">Loading your workspace…</p>}
          {ready && <Routes>
            <Route index element={<Navigate to={base + "/dashboard"} replace />} />
            <Route path="dashboard" element={<DashboardPage base={base} />} />
            <Route path="leads" element={<LeadsPage />} />
            <Route path="analytics" element={<Navigate to={base + "/dashboard"} replace />} />
            <Route path="settings" element={<SettingsPage demo={demo} user={user} onSignOut={signOut} isAdmin={Boolean(access?.is_admin)} />} />
            <Route path="settings/access" element={access?.is_admin ? <AccessAdmin /> : <Navigate to={base + "/settings"} replace />} />
            <Route path="*" element={<Navigate to={base + "/dashboard"} replace />} />
          </Routes>}
        </main>
      </div>
    </div>
  </>;
}
