import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../dashboard/Icon.jsx";
import { dueSoon, localDate } from "../lib/pipeline.js";

const links = [
  { key: "dashboard", path: "/dashboard", label: "Dashboard", icon: "grid" },
  { key: "leads", path: "/leads", label: "Leads", icon: "users" },
  { key: "due", path: "/leads?view=due", label: "Due now", icon: "clock" },
  { key: "settings", path: "/settings", label: "Settings", icon: "settings" },
];

export default function WorkspaceSidebar({ base, activeNav, compact, toggle, workspaceName, demo, leads }) {
  const [today, setToday] = useState(localDate);
  useEffect(() => {
    const updateDate = () => setToday(localDate());
    const interval = window.setInterval(updateDate, 60000);
    document.addEventListener("visibilitychange", updateDate);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", updateDate);
    };
  }, []);
  const dueCount = leads?.filter((lead) => dueSoon(lead, today)).length;
  const toggleLabel = compact ? "Expand sidebar" : "Collapse sidebar";
  return (
    <aside className="sidebar crm-sidebar">
      <Link to="/" className="sidebar-brand" aria-label="LeadCRM home" title="LeadCRM home">
        <span className="brand-mark"><Icon name="mark" size={23} /></span>
        <span className="crm-sidebar-brand-name"><strong>LeadCRM</strong><small>Business pipeline</small></span>
      </Link>
      <button type="button" className="crm-sidebar-toggle" aria-expanded={!compact} aria-controls="crm-sidebar-nav"
        aria-label={toggleLabel} title={toggleLabel} onClick={toggle}>
        <Icon name="chevron" size={15} />
      </button>
      <div className="nav-caption">Workspace</div>
      <nav id="crm-sidebar-nav" className="crm-sidebar-nav" aria-label="Workspace navigation">
        {links.map(({ key, path, label, icon }) => {
          const active = activeNav === key;
          const hasCount = key === "due" && dueCount !== undefined;
          const name = hasCount ? `${label}, ${dueCount} ${dueCount === 1 ? "lead" : "leads"}` : label;
          return <Link key={key} to={base + path}
            aria-current={active ? "page" : undefined} className={active ? "active" : undefined}
            aria-label={name} title={name}>
            <Icon name={icon} />
            <span className="crm-sidebar-link-label">{label}</span>
            {hasCount && <span className="crm-sidebar-count" data-empty={dueCount === 0} aria-hidden="true">{dueCount > 99 ? "99+" : dueCount}</span>}
          </Link>;
        })}
      </nav>
      <div className="workspace-note" title={workspaceName}>
        <Icon name="storage" />
        <span className="crm-sidebar-note-label"><strong>{workspaceName}</strong><small>{demo ? "Sample data · this browser only" : "Saved to your account"}</small></span>
      </div>
    </aside>
  );
}
