import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../dashboard/Icon.jsx";
import { googleEnabled, signInWithGoogle } from "../cloud.js";

const features = [
  { icon: "users", title: "Keep leads organized", text: "Capture contact details, notes, and sources. Search and filter by stage or owner when you need to find someone." },
  { icon: "chart", title: "See where leads get stuck", text: "Open your pipeline to spot follow-ups, track conversions, and see which sources bring in leads." },
  { icon: "storage", title: "A private workspace", text: "Your signed-in workspace belongs to your account. Try the demo to explore sample records without signing in." },
];

export function SiteBrand() {
  return <Link to="/" className="site-brand"><span className="brand-mark"><Icon name="mark" size={22} /></span>LeadCRM</Link>;
}

export function SignInButton({ user }) {
  const [status, setStatus] = useState("");
  if (user) return <Link to="/app/dashboard" className="primary icon-button">Open workspace <Icon name="arrow" size={17} /></Link>;
  return <div className="signin-action">
    <button className="primary icon-button google-button" disabled={!googleEnabled || status === "Connecting…"} onClick={async () => {
      setStatus("Connecting…");
      try { await signInWithGoogle(); } catch { setStatus("Couldn’t start sign-in. Try again."); }
    }}><span className="google-icon" aria-hidden="true">G</span> Continue with Google</button>
    {!googleEnabled && <small>Google sign-in isn’t available yet.</small>}
    {status && <small role="status">{status}</small>}
  </div>;
}

export default function HomePage({ user, signInFailed }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const watcher = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          target.animate([{ opacity: .4, transform: "translateY(16px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 500, easing: "cubic-bezier(.2,.75,.3,1)" });
          watcher.unobserve(target);
        }
      });
    }, { threshold: .15 });
    document.querySelectorAll("[data-reveal]").forEach((element) => watcher.observe(element));
    return () => watcher.disconnect();
  }, []);

  return <div className="site">
    <header className="site-top"><div className="site-shell site-nav">
      <SiteBrand />
      <nav aria-label="Site navigation"><a href="#features">Features</a><Link to="/demo/dashboard" className="secondary icon-button">Try the demo <Icon name="arrow" size={16} /></Link></nav>
    </div></header>
    <main id="main-content">
      <div className="site-shell hero">
        <div className="hero-copy">
          <p className="site-kicker"><span /> A simpler lead tracker</p>
          <h1>Know who needs your <em>next move.</em></h1>
          <p>Capture leads, track follow-ups, and see what’s converting. One dashboard for the work between first contact and a yes.</p>
          {signInFailed && <p className="inline-error" role="alert">Google sign-in didn’t finish. Please try again.</p>}
          <div className="hero-actions"><SignInButton user={user} /><Link to="/demo/dashboard" className="secondary icon-button">Explore with sample data <Icon name="arrow" size={17} /></Link></div>
        </div>
        <div className="hero-visual" aria-label="Illustration of the CRM dashboard">
          <div className="hero-window" data-reveal>
            <div className="window-header"><div className="window-lights"><i/><i/><i/></div><strong>Pipeline overview</strong><span>Sample data</span></div>
            <div className="window-body">
              <div className="window-metrics"><div><span>Open leads</span><strong>24</strong></div><div><span>Follow-ups</span><strong>8</strong></div><div><span>Converted</span><strong>6</strong></div></div>
              <div className="window-chart"><h2>Leads by status</h2>
                {[[ "New", 78, "#7e8bff" ],[ "Follow-up", 64, "#f3b96c" ],[ "Qualified", 50, "#56c7bf" ],[ "Converted", 42, "#80c798" ]].map(([label, percent, fill], index) => <div key={label} className="window-bar">
                  <span>{label}</span><span><i style={{ "--size": percent + "%", "--fill": fill, "--delay": index * 90 + "ms" }} /></span>
                </div>)}
              </div>
              <div className="window-foot"><span className="metric-icon teal"><Icon name="check" size={17} /></span><span><strong>Follow-ups are visible at a glance</strong><small>Click a stage to open its leads</small></span></div>
            </div>
          </div>
        </div>
      </div>
      <section className="features site-shell" id="features">
        <div className="section-intro" data-reveal><p className="eyebrow">What you can do</p><h2>Less sorting. More follow-through.</h2></div>
        <div className="feature-grid">{features.map(({ icon, title, text }) => <article className="feature-card" key={title} data-reveal><span className="metric-icon indigo"><Icon name={icon} /></span><h3>{title}</h3><p>{text}</p></article>)}</div>
        <div className="site-cta" data-reveal><div><h2>Take a look around</h2><p>The interactive demo uses sample records, not real leads.</p></div><Link to="/demo/dashboard" className="secondary icon-button">Open the demo <Icon name="arrow" size={17} /></Link></div>
      </section>
    </main>
    <footer className="site-footer"><div className="site-shell"><SiteBrand /><Link to="/privacy">Privacy</Link></div></footer>
  </div>;
}

export function PrivacyPage() {
  return <div className="site"><header className="site-top"><div className="site-shell site-nav"><SiteBrand /><Link to="/">Home</Link></div></header><main className="site-shell privacy">
    <p className="eyebrow">LeadCRM</p><h1>Privacy</h1>
    <p>LeadCRM uses Google for sign-in. It uses your account identifier to keep your workspace separate from other accounts. LeadCRM does not request access to your Gmail, Drive, or Google Contacts.</p>
    <p>A signed-in workspace stores the lead details and settings you enter. Only add contact information you’re permitted to store. Removing a lead removes it from your workspace. The demo uses synthetic sample records and saves edits only in your current browser.</p>
    <p>LeadCRM is hosted on Vercel. Supabase provides sign-in and database storage. As with other web services, these providers may process technical information to operate and secure the site.</p>
    <p>Sign out when you finish on a shared device.</p>
    <Link to="/" className="secondary icon-button">Back to home</Link>
  </main></div>;
}
