import { useEffect, useState } from "react";
import { Routes, Route, Navigate, NavLink, Link, useLocation } from "react-router-dom";
import LeadsPage from "./leads/LeadsPage.jsx";
import SettingsPage from "./settings/SettingsPage.jsx";
import DashboardPage from "./dashboard/DashboardPage.jsx";
import { AppProvider, useApp } from "./store/AppContext.jsx";
import { Icon } from "./dashboard/Icon.jsx";
import { cloud } from "./cloud.js";
import HomePage, { SignInButton, SiteBrand } from "./site/HomePage.jsx";

const nav = [["dashboard", "Dashboard", "grid"], ["leads", "Leads", "users"], ["settings", "Settings", "settings"]];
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
  return <Routes>
    <Route path="/" element={<HomePage user={allowed ? user : null} signInFailed={new URLSearchParams(location.search).has("signin")} />} />
    <Route path="/auth/callback" element={checking ? <Gate title="Finishing sign-in…" /> : <Navigate to={allowed ? "/app/dashboard" : "/?signin=failed"} replace />} />
    <Route path="/demo/*" element={<AppProvider key="demo" demo><Workspace demo user={null} /></AppProvider>} />
    <Route path="/app/*" element={checking ? <Gate title="Opening LeadCRM…" /> : allowed ? <AppProvider key={user.id} user={user}><Workspace user={user} /></AppProvider> : <Gate title="Open your workspace"><SignInButton /><Link to="/demo/dashboard" className="secondary icon-button">Try the demo instead</Link></Gate>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

function Gate({ title, children }) {
  return <div className="site gate"><div><SiteBrand /><h1>{title}</h1><div className="gate-actions">{children}</div></div></div>;
}

function Workspace({ demo = false, user }) {
  const { pathname } = useLocation();
  const { state, error, reload, ready, saving } = useApp();
  const [signOutError, setSignOutError] = useState(false);
  const base = workspacePath(pathname);
  const workspaceName = state?.settings?.preferences?.workspaceName?.trim() || (demo ? "Demo workspace" : "LeadCRM workspace");
  async function signOut() {
    setSignOutError(false);
    const { error } = await cloud.auth.signOut({ scope: "local" });
    if (error) { setSignOutError(true); throw error; }
  }
  const currentPage = nav.find(([route]) => pathname === base + "/" + route)?.[1] ?? "Dashboard";
  return <>
    <a className="skip-link" href="#workspace" onClick={(event) => {
      event.preventDefault(); document.getElementById("workspace")?.focus();
    }}>Skip to content</a>
    <div className="app crm-app">
      <aside className="sidebar">
        <Link to="/" className="sidebar-brand" aria-label="LeadCRM home">
          <span className="brand-mark"><Icon name="mark" size={23} /></span>
          <span><strong>LeadCRM</strong><small>Business pipeline</small></span>
        </Link>
        <div className="nav-caption">Workspace</div>
        <nav aria-label="Workspace navigation">
          {nav.map(([route, label, icon]) => (
            <NavLink key={route} to={base + "/" + route}><Icon name={icon} />{label}</NavLink>
          ))}
        </nav>
        <div className="workspace-note"><Icon name="storage" /><span><strong title={workspaceName}>{workspaceName}</strong><small>{demo ? "Sample data · this browser only" : "Saved to your account"}</small></span></div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb"><Link to="/" className="crm-back-home">Home</Link><Icon name="chevron" size={14} /><span>{currentPage}</span></div>
          <div className="topbar-actions">
            <span className="local-label" role="status"><span /> {demo ? "Demo mode" : saving ? "Saving…" : "Private workspace"}</span>
            {user && <button className="secondary signout" onClick={() => { signOut().catch(() => {}); }}>Sign out</button>}
          </div>
        </header>
        <main className="main" id="workspace" tabIndex={-1}>
          {signOutError && <div role="alert" className="workspace-error">Could not sign out. Please try again.</div>}
          {error && <div role="alert" className="workspace-error">{error} <button className="secondary" onClick={reload} disabled={saving}>Reload saved data</button></div>}
          {!ready && !error && <p role="status" className="workspace-loading">Loading your workspace…</p>}
          {ready && <Routes>
            <Route index element={<Navigate to={base + "/dashboard"} replace />} />
            <Route path="dashboard" element={<DashboardPage base={base} />} />
            <Route path="leads" element={<LeadsPage />} />
            <Route path="analytics" element={<Navigate to={base + "/dashboard"} replace />} />
            <Route path="settings" element={<SettingsPage demo={demo} user={user} onSignOut={signOut} />} />
            <Route path="*" element={<Navigate to={base + "/dashboard"} replace />} />
          </Routes>}
        </main>
      </div>
    </div>
  </>;
}
