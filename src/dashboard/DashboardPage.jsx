import { Link } from "react-router-dom";
import { useApp } from "../store/AppContext.jsx";
import { Icon } from "./Icon.jsx";
import { StatusBadge } from "./StatusBadge.jsx";

const colors = ["#5262dd", "#0d968d", "#e39838", "#7094de", "#a36cd4", "#66758f"];
const pipeline = [
  ["New", "#5262dd"],
  ["Follow-Up", "#e39838"],
  ["Qualified", "#0d968d"],
  ["Converted", "#47855b"],
  ["Unqualified", "#7b879e"],
];

function countBy(leads, key, fallback) {
  const counts = new Map();
  for (const lead of leads) {
    const name = lead[key]?.trim() || fallback;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return counts;
}

function Metric({ label, value, hint, icon, tone }) {
  return <article className="metric"><div className="metric-top"><span>{label}</span><span className={`metric-icon ${tone}`}><Icon name={icon} size={18} /></span></div><strong>{value.toLocaleString()}</strong><p>{hint}</p></article>;
}

function PanelHeading({ title, children }) {
  return <div className="panel-heading"><h2>{title}</h2><p>{children}</p></div>;
}

const dateFormatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

export default function DashboardPage({ base }) {
  const { state } = useApp();
  const leads = state.leads;
  const total = leads.length;
  const statuses = countBy(leads, "status", "Unknown");
  const sources = [...countBy(leads, "source", "Unspecified")].sort((a, b) => b[1] - a[1]);
  const additional = [...statuses.keys()].filter((name) => !pipeline.some(([stage]) => stage === name));
  const stages = [...pipeline, ...additional.map((name) => [name, "#7b879e"])];
  const converted = statuses.get("Converted") ?? 0;
  const recent = [...leads].sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")).slice(0, 5);

  return (
    <section className="page dashboard">
      <div className="page-header">
        <div><p className="eyebrow">Pipeline overview</p><h1>Dashboard</h1><p className="page-subtitle">Track lead progress, follow-ups, and sources at a glance.</p></div>
        <Link className="primary icon-button" to={base + "/leads?new=1"}><Icon name="plus" size={18} /> Add lead</Link>
      </div>
      <div className="metrics" aria-label="Pipeline metrics">
        <Metric label="Total leads" value={total} hint="Across all statuses" icon="users" tone="indigo" />
        <Metric label="Follow-up" value={statuses.get("Follow-Up") ?? 0} hint="Marked for follow-up" icon="clock" tone="amber" />
        <Metric label="Qualified" value={statuses.get("Qualified") ?? 0} hint="Currently qualified" icon="target" tone="teal" />
        <Metric label="Converted" value={converted} hint={total ? `${Math.round(converted / total * 100)}% of total leads` : "No leads yet"} icon="check" tone="green" />
      </div>
      <div className="dashboard-grid">
        <section className="dashboard-panel">
          <PanelHeading title="Lead pipeline">Current lead count by status</PanelHeading>
          <div className="pipeline">
            {stages.map(([status, color]) => {
              const count = statuses.get(status) ?? 0;
              return <Link key={status} to={`${base}/leads?status=${encodeURIComponent(status)}`} className="pipeline-row" aria-label={`${status}: ${count} leads. View leads`}>
                <span>{status}</span><span className="track" aria-hidden="true"><span style={{ "--size": `${total ? count / total * 100 : 0}%`, "--fill": color }} /></span><strong>{count}</strong>
              </Link>;
            })}
          </div>
        </section>
        <section className="dashboard-panel">
          <PanelHeading title="Lead sources">Where your leads came from</PanelHeading>
          {sources.length ? <>
            <div className="source-strip" aria-hidden="true">
              {sources.map(([source, count], index) => <span key={source} style={{ flexGrow: count, background: colors[index % colors.length] }} />)}
            </div>
            <ul className="source-list">
              {sources.map(([source, count], index) => <li key={source}>
                <span className="source-dot" aria-hidden="true" style={{ background: colors[index % colors.length] }} /> <span>{source}</span><strong>{count}</strong>
              </li>)}
            </ul>
          </> : <p className="panel-empty">Source breakdown will appear once you add leads.</p>}
        </section>
      </div>
      <section className="dashboard-panel recent-panel">
        <div className="recent-heading"><PanelHeading title="Recent leads">Most recently updated across the pipeline</PanelHeading><Link to={base + "/leads"} className="secondary icon-button">View all leads <Icon name="arrow" size={16} /></Link></div>
        {recent.length ? <div className="table-wrap recent-table"><table className="table"><thead><tr><th scope="col">Lead</th><th scope="col">Status</th><th scope="col">Source</th><th scope="col">Owner</th><th scope="col">Updated</th></tr></thead><tbody>
          {recent.map((lead, index) => <tr key={lead.id}>
            <td><div className="lead-identity"><span className={`lead-avatar av-${index % 4}`} aria-hidden="true">{lead.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div><strong>{lead.name}</strong><small>{lead.email || lead.phone || "No contact details"}</small></div></div></td>
            <td><StatusBadge status={lead.status} /></td><td>{lead.source || "Unspecified"}</td><td>{lead.assignedTo || "Unassigned"}</td><td>{lead.updatedAt && !Number.isNaN(Date.parse(lead.updatedAt)) ? dateFormatter.format(new Date(lead.updatedAt)) : "—"}</td>
          </tr>)}
        </tbody></table></div> : <p className="panel-empty">No leads yet. Add your first lead to get started.</p>}
      </section>
    </section>
  );
}
