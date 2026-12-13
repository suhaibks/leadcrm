import { Link } from "react-router-dom";
import { useApp } from "../store/AppContext.jsx";
import { Icon } from "./Icon.jsx";
import { StatusBadge } from "./StatusBadge.jsx";
import { dueSoon, isClosed, isWon, leadTitle, leadService, orderedFollowUps, followUpState, formatFollowUp, statusNames } from "../lib/pipeline.js";

const chartColors=["#5965d9","#e29e4c","#218b79","#7786a7","#9870b8"];

export default function DashboardPage({base}) {
  const {state,canWrite}=useApp();
  const leads=state.leads;
  const due=orderedFollowUps(leads.filter((lead)=>dueSoon(lead)));
  const upcoming=orderedFollowUps(leads.filter((lead)=>followUpState(lead)==="upcoming"));
  const open=leads.filter((lead)=>!isClosed(lead)).length;
  const won=leads.filter(isWon).length;
  const stages=statusNames(state).map((stage)=>[stage,leads.filter((lead)=>lead.status===stage).length]);
  const sourceCounts=new Map();
  for(const lead of leads) {const s=lead.source || "Unspecified"; sourceCounts.set(s,(sourceCounts.get(s)??0)+1);}
  const sources=[...sourceCounts].sort((a,b)=>b[1]-a[1]).slice(0,5);
  const recentlyUpdated=[...leads].sort((a,b)=>(b.updatedAt||"").localeCompare(a.updatedAt||"")).slice(0,4);
  const queue=[...due,...upcoming].slice(0,6);
  const stats=[
    {label:"Open opportunities",value:open,icon:"target",hint:"Active deals in your pipeline",to:"?view=open"},
    {label:"Needs follow-up",value:due.length,icon:"clock",hint:"Due, overdue, or waiting for a date",to:"?view=due"},
    {label:"Converted clients",value:won,icon:"check",hint:"Won opportunities",to:"?view=won"},
  ];
  return <section className="page crm-page">
    <div className="crm-pagehead"><div><p className="eyebrow">Workspace overview</p><h1>Dashboard</h1><p className="page-subtitle">See who needs a reply and where your opportunities stand.</p></div>{canWrite&&<Link className="primary icon-button" to={base+"/leads?new=1"}><Icon name="plus" size={17} /> Add lead</Link>}</div>
    <div className="crm-overview" aria-label="Workspace metrics">{stats.map(({label,value,icon,hint,to})=><Link className="crm-stat" key={label} to={base+"/leads"+to}><span className="crm-stat-label"><span className="crm-tile-icon"><Icon name={icon} size={17}/></span>{label}<Icon name="arrow" size={15}/></span><strong>{value.toLocaleString()}</strong><small>{hint}</small></Link>)}</div>
    <div className="crm-dash-grid">
      <section className="crm-panel">
        <div className="crm-panelhead"><div><span className="eyebrow">Next actions</span><h2>Follow-up queue</h2><p>Overdue and due first, then upcoming.</p></div>{queue.length>0&&<Link className="crm-text-link" to={base+"/leads?view=follow-up"}>View follow-ups <Icon name="chevron" size={15}/></Link>}</div>
        {queue.length ? <ul className="crm-queue">{queue.map((lead)=><li key={lead.id}><Link to={base+"/leads?lead="+encodeURIComponent(lead.id)}><span className="crm-contact-icon" aria-hidden="true">{leadTitle(lead).slice(0,2).toUpperCase()}</span><span className="crm-row-names"><strong>{leadTitle(lead)}</strong><small>{leadService(lead)||lead.name||"No service specified"}</small></span><span className={"crm-due "+followUpState(lead)}>{formatFollowUp(lead)}</span></Link></li>)}</ul> : <Empty icon="clock" title={leads.length?"No follow-ups scheduled":"Start with your first lead"} text={leads.length?"Set a next follow-up date on a lead to bring it into this queue.":"Add a business or website enquiry to start building your pipeline."} />}
      </section>
      <section className="crm-panel" aria-label="Pipeline insights">
        <div className="crm-panelhead"><div><span className="eyebrow">Pipeline insights</span><h2>Leads by stage</h2><p>{leads.length} total {leads.length===1?"lead":"leads"}</p></div><span className="crm-tile-icon"><Icon name="chart" size={17}/></span></div>
        {leads.length ? <div className="crm-bars">{stages.map(([stage,count],index)=><Link className="crm-bar" key={stage} to={base+"/leads?status="+encodeURIComponent(stage)} aria-label={stage+": "+count+" leads"}><span>{stage}</span><span className="crm-bar-track" aria-hidden="true"><i style={{"--barWidth":count/Math.max(...stages.map(([,v])=>v),1)*100+"%","--barColor":chartColors[index%chartColors.length],"--barDelay":index*35+"ms"}}/></span><strong>{count}</strong></Link>)}</div> : <Empty icon="chart" title="No pipeline data yet" text="Stage counts appear after you add a lead."/>}
      </section>
      <section className="crm-panel"><div className="crm-panelhead"><div><h2>Recently updated</h2><p>Jump back into a lead you worked on.</p></div><Link className="crm-text-link" to={base+"/leads"}>All leads <Icon name="chevron" size={15}/></Link></div>
        {recentlyUpdated.length ? <ul className="crm-queue crm-recent">{recentlyUpdated.map((lead)=><li key={lead.id}><Link to={base+"/leads?lead="+encodeURIComponent(lead.id)}><span className="crm-row-names"><strong>{leadTitle(lead)}</strong><small>{leadService(lead)||"No service specified"}</small></span><StatusBadge status={lead.status}/></Link></li>)}</ul> : <Empty icon="users" title="No leads yet" text="Your latest updates will show here."/>}
      </section>
      <section className="crm-panel"><div className="crm-panelhead"><div><h2>Top lead sources</h2><p>Where your enquiries come from.</p></div></div>{sources.length ? <div className="crm-bars">{sources.map(([source,count],index)=><Link className="crm-bar" key={source} to={base+"/leads?source="+encodeURIComponent(source)} aria-label={source+": "+count+" leads"}><span>{source}</span><span className="crm-bar-track" aria-hidden="true"><i style={{"--barWidth":count/Math.max(sources[0][1],1)*100+"%","--barColor":chartColors[index%chartColors.length]}}/></span><strong>{count}</strong></Link>)}</div>:<Empty icon="chart" title="No lead sources yet" text="Choose a source when you add a lead."/>}</section>
    </div>
  </section>;
}

function Empty({icon,title,text}) {
  return <div className="crm-empty"><span className="crm-tile-icon"><Icon name={icon}/></span><strong>{title}</strong><p>{text}</p></div>;
}
