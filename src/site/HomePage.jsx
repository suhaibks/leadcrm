import { useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../dashboard/Icon.jsx";
import { googleEnabled, signInWithGoogle } from "../cloud.js";
import "./home.css";

const tools = [
  { number: "01", icon: "clock", title: "Know who to follow up with", text: "Open the dashboard to see which conversations need attention and which website enquiries have moved to the next stage." },
  { number: "02", icon: "users", title: "Find the full story on a lead", text: "Search your lead list, narrow it by status or source, and keep the company, contact details, and requested services together." },
  { number: "03", icon: "storage", title: "Keep your work in your account", text: "Use Google sign-in to open your own private workspace. The demo uses sample records and stays separate." },
];

const leads = [
  { initials: "AM", tone: "lilac", name: "Avery Morgan", company: "Northline Studio", stage: "Follow-up", kind: "amber" },
  { initials: "SK", tone: "mint", name: "Samira Khan", company: "Cedar & Co.", stage: "Qualified", kind: "green" },
  { initials: "ML", tone: "sand", name: "Micah Lee", company: "Fieldwork Labs", stage: "New", kind: "blue" },
];

export function SiteBrand() {
  return <Link to="/" className="site-brand"><span className="brand-mark"><Icon name="mark" size={22} /></span>LeadCRM</Link>;
}

function GoogleMark() {
  return <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4 6.2v5.1h6.5c3.9-3.6 6.1-8.8 6.1-14.9Z"/>
    <path fill="#34A853" d="M24 44c5.5 0 10.2-1.8 13.6-5l-6.5-5a12.3 12.3 0 0 1-18.3-6.4H6v5.2A20.5 20.5 0 0 0 24 44Z"/>
    <path fill="#FBBC05" d="M12.8 27.6a12 12 0 0 1 0-7.2v-5.2H6a20 20 0 0 0 0 17.6l6.8-5.2Z"/>
    <path fill="#EA4335" d="M24 12c3 0 5.6 1 7.7 3l5.7-5.6A19.1 19.1 0 0 0 24 4 20.5 20.5 0 0 0 6 15.2l6.8 5.2A12 12 0 0 1 24 12Z"/>
  </svg>;
}

export function SignInButton({ user }) {
  const [status, setStatus] = useState("");
  if (user) return <Link to="/app/dashboard" className="primary icon-button">Open workspace <Icon name="arrow" size={17} /></Link>;
  return <div className="signin-action">
    <button type="button" className="primary icon-button google-button" disabled={!googleEnabled || status === "Connecting…"} onClick={async () => {
      setStatus("Connecting…");
      try { await signInWithGoogle(); } catch { setStatus("Couldn’t start sign-in. Try again."); }
    }}><GoogleMark /> Continue with Google</button>
    {!googleEnabled && <small>Google sign-in isn’t available yet.</small>}
    {status && <small role="status">{status}</small>}
  </div>;
}

function WorkspacePreview() {
  return <figure className="lch-preview">
    <figcaption><span><i /> PRODUCT PREVIEW</span><span>Illustrative sample data</span></figcaption>
    <div className="lch-window">
      <div className="lch-mock-nav" aria-hidden="true">
        <span className="lch-mock-logo"><Icon name="mark" size={19} /></span>
        <span className="lch-mock-nav-active"><Icon name="grid" size={17} /></span>
        <span><Icon name="users" size={17} /></span>
        <span><Icon name="settings" size={17} /></span>
      </div>
      <div className="lch-mock-content">
        <div className="lch-mock-header"><div><span>WORKSPACE</span><strong>Pipeline overview</strong></div><Icon name="chart" size={24} /></div>
        <div className="lch-mock-metrics">
          <div><span>Open leads</span><strong>12</strong></div>
          <div className="is-active"><span>For follow-up</span><strong>4</strong></div>
          <div><span>Converted</span><strong>6</strong></div>
        </div>
        <div className="lch-mock-list">
          <p>Recent leads</p>
          <ul>{leads.map(({ initials, tone, name, company, stage, kind }) => <li key={name}>
            <span className={`lch-mock-avatar ${tone}`} aria-hidden="true">{initials}</span>
            <span className="lch-mock-name"><strong>{name}</strong><small>{company}</small></span>
            <span className={`lch-mock-stage ${kind}`}>{stage}</span>
          </li>)}</ul>
        </div>
      </div>
    </div>
  </figure>;
}

export default function HomePage({ user, signInFailed }) {
  return <div className="lch">
    <a className="lch-skip" href="#main-content">Skip to content</a>
    <header className="lch-header"><div className="lch-wrap lch-nav">
      <SiteBrand />
      <nav aria-label="Site navigation">
        <a className="lch-nav-workflow" href="#workflow">Workflow</a>
        <Link className="lch-btn lch-btn-nav" to="/demo/dashboard">View demo <Icon name="arrow" size={15} /></Link>
      </nav>
    </div></header>
    <main id="main-content">
      <section className="lch-hero">
        <div className="lch-wrap lch-hero-grid">
          <div className="lch-hero-copy">
            <p className="lch-eyebrow"><i /> CRM FOR WEBSITE PROJECTS</p>
            <h1>Every lead.<br /><em>A clear next step.</em></h1>
            <p className="lch-hero-description">Track enquiries for websites and redesigns, log follow-ups, and see which prospects become clients. Keep every conversation connected to the business behind it.</p>
            {signInFailed && <p className="inline-error" role="alert">Google sign-in didn’t finish. Please try again.</p>}
            <div className="lch-actions"><SignInButton user={user} /><Link className="lch-btn lch-btn-demo" to="/demo/dashboard">Try the demo <Icon name="arrow" size={17} /></Link></div>
            <p className="lch-action-note">The demo opens with sample data. No sign-in required.</p>
          </div>
          <WorkspacePreview />
        </div>
      </section>
      <section className="lch-wrap lch-workflow" id="workflow" aria-labelledby="workflow-title">
        <p className="lch-eyebrow"><i /> HOW IT WORKS</p>
        <h2 id="workflow-title">From website enquiry to client.</h2>
        <div className="lch-features">{tools.map(({ number, icon, title, text }) => <article key={title}>
          <div className="lch-card-top"><span><Icon name={icon} size={21} /></span><small aria-hidden="true">{number}</small></div>
          <h3>{title}</h3><p>{text}</p>
        </article>)}</div>
      </section>
      <section className="lch-wrap lch-bottom" aria-labelledby="demo-title">
        <div><p className="lch-eyebrow"><i /> EXPLORE LEADCRM</p><h2 id="demo-title">Take a look at the workspace.</h2><p>See the dashboard and practice managing a few sample website enquiries.</p></div>
        <Link className="lch-btn lch-btn-bottom" to="/demo/dashboard">Open the demo <Icon name="arrow" size={17} /></Link>
      </section>
    </main>
    <footer className="lch-footer"><div className="lch-wrap lch-footer-inner">
      <SiteBrand />
      <nav aria-label="Legal"><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Service</a></nav>
    </div></footer>
  </div>;
}
