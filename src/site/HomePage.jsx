import { useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../dashboard/Icon.jsx";
import { googleEnabled, signInWithGoogle } from "../cloud.js";
import "./home.css";

const workflow = [
  { number: "01", icon: "users", title: "Log the enquiry", text: "Blue Finch Bakery needs an online shop. Add the business, the contact, and the requested service in one lead record." },
  { number: "02", icon: "clock", title: "Set the next step", text: "Set a follow-up date to ask about the menu and delivery area. The dashboard shows the lead when that follow-up is due." },
  { number: "03", icon: "check", title: "Move the deal forward", text: "Record what the client decides, move the lead to Proposal sent, and mark it Converted when they say yes." },
];

const tools = [
  { icon: "grid", title: "Dashboard", path: "/demo/dashboard", description: "See what needs attention before opening the full lead list.", details: ["Today’s and overdue follow-ups", "Open and converted enquiries", "Stage counts and top lead sources"] },
  { icon: "users", title: "Lead management", path: "/demo/leads", description: "Keep the company, contact, and project in one place.", details: ["Search by company, contact, or email", "Filter by stage, owner, or source", "Save project notes and the next follow-up date"] },
  { icon: "settings", title: "Workspace settings", path: "/demo/settings", description: "Use the stages and services that fit how you work.", details: ["Customize stages, sources, and services", "Set the default stage and manage owner labels", "Download a JSON backup of leads and settings"] },
];

const questions = [
  { title: "Who is LeadCRM for?", text: "It’s for freelancers and small web businesses tracking enquiries for new websites, redesigns, landing pages, online shops, and ongoing maintenance." },
  { title: "Can I try it without an account?", text: "Yes. The interactive demo opens with fictional leads. Changes stay in this browser and do not carry into your signed-in workspace." },
  { title: "Does LeadCRM send reminder emails or contact leads for me?", text: "No. A follow-up date puts the lead in your in-app queue. You decide when and how to contact the client." },
  { title: "Can another person see my workspace?", text: "Your signed-in workspace is private to your Google account. Owner labels organize leads but do not invite people or give them access." },
  { title: "Can I take my records with me?", text: "Yes. Settings lets you download a JSON backup of your saved leads and workspace settings." },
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
  return <div className="lch" id="top">
    <a className="lch-skip" href="#main-content">Skip to content</a>
    <header className="lch-header"><div className="lch-wrap lch-nav">
      <SiteBrand />
      <nav aria-label="Site navigation">
        <a className="lch-nav-workflow" href="#workflow">Workflow</a>
        <a className="lch-nav-workflow" href="#workspace-tour">Workspace</a>
        <a className="lch-nav-workflow" href="#faq">FAQ</a>
        <Link className="lch-btn lch-btn-nav" to="/demo/dashboard">View demo <Icon name="arrow" size={15} /></Link>
      </nav>
    </div></header>
    <main id="main-content">
      <section className="lch-hero">
        <div className="lch-wrap lch-hero-grid">
          <div className="lch-hero-copy">
            <p className="lch-eyebrow"><i /> CRM FOR WEBSITE PROJECTS</p>
            <h1>Every lead.<br /><em>A clear next step.</em></h1>
            <p className="lch-hero-description">Track enquiries for websites and redesigns. Keep the company, project notes, and next follow-up together, from first enquiry to signed client.</p>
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
        <p className="lch-section-summary">Here’s what one website enquiry might look like in LeadCRM.</p>
        <div className="lch-features">{workflow.map(({ number, icon, title, text }) => <article key={title}>
          <div className="lch-card-top"><span><Icon name={icon} size={21} /></span><small aria-hidden="true">{number}</small></div>
          <h3>{title}</h3><p>{text}</p>
        </article>)}</div>
      </section>
      <section className="lch-tour-band" id="workspace-tour" aria-labelledby="tour-title">
        <div className="lch-wrap lch-tour">
          <p className="lch-eyebrow"><i /> INSIDE THE WORKSPACE</p>
          <h2 id="tour-title">Three screens for the work you do.</h2>
          <div className="lch-tour-grid">{tools.map(({ icon, title, path, description, details }) => <article key={title} className="lch-tour-card">
            <span className="lch-tour-icon"><Icon name={icon} size={20} /></span>
            <h3>{title}</h3><p>{description}</p>
            <ul>{details.map((detail) => <li key={detail}><Icon name="check" size={15} /><span>{detail}</span></li>)}</ul>
            <Link to={path} className="lch-link-arrow">Preview {title.toLowerCase()} <Icon name="arrow" size={15} /></Link>
          </article>)}</div>
        </div>
      </section>
      <section className="lch-wrap lch-faq" id="faq" aria-labelledby="faq-title">
        <div><p className="lch-eyebrow"><i /> BEFORE YOU START</p><h2 id="faq-title">Common questions</h2><p className="lch-section-summary">What to expect from the demo and your private workspace.</p></div>
        <div className="lch-faq-list">{questions.map(({ title, text }) => <details key={title}><summary>{title}</summary><p>{text}</p></details>)}</div>
      </section>
      <section className="lch-wrap lch-bottom" aria-labelledby="demo-title">
        <div><p className="lch-eyebrow"><i /> EXPLORE LEADCRM</p><h2 id="demo-title">Take a look at the workspace.</h2><p>See the dashboard and practice managing a few sample website enquiries.</p></div>
        <Link className="lch-btn lch-btn-bottom" to="/demo/dashboard">Open the demo <Icon name="arrow" size={17} /></Link>
      </section>
    </main>
    <footer className="lch-footer">
      <div className="lch-wrap lch-footer-grid">
        <div className="lch-footer-brand"><SiteBrand /><p>A CRM for website enquiries, follow-ups, and business clients.</p></div>
        <nav aria-label="Product" className="lch-footer-links">
          <h2>Product</h2><a href="#workflow">How it works</a><a href="#workspace-tour">Workspace guide</a><Link to="/demo/dashboard">Interactive demo</Link>
        </nav>
        <nav aria-label="Resources" className="lch-footer-links">
          <h2>Resources</h2><a href="#faq">Common questions</a><a href="https://github.com/suhaibks/leadcrm">Source on GitHub <Icon name="external" size={13} /></a>
        </nav>
        <nav aria-label="Legal and account" className="lch-footer-links">
          <h2>Legal &amp; account</h2><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Service</a><a href="/privacy#deletion">Account deletion</a>
        </nav>
      </div>
      <div className="lch-wrap lch-footer-base"><span>© {new Date().getFullYear()} LeadCRM</span><a href="#top">Back to top <span aria-hidden="true">↑</span></a></div>
    </footer>
  </div>;
}
