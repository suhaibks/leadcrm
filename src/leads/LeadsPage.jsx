import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useApp } from "../store/AppContext.jsx";
import LeadFormModal from "./LeadFormModal.jsx";
import { Icon } from "../dashboard/Icon.jsx";
import { StatusBadge } from "../dashboard/StatusBadge.jsx";
import { asWebUrl, formatFollowUp, followUpState, dueSoon, isClosed, isWon, leadTitle, leadService, dateLabel, statusNames } from "../lib/pipeline.js";

const views = [["all","All leads"],["open","Open"],["follow-up","Follow-ups"],["due","Due now"],["won","Converted"]];
const PAGE_SIZE=12;
const distinct=(values)=>[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b));

export default function LeadsPage() {
  const {state,dispatch,saving,canWrite}=useApp();
  const [params,setParams]=useSearchParams();
  const [query,setQuery]=useState("");
  const [sort,setSort]=useState("default");
  const [pageno,setPage]=useState(1);
  const [more,setMore]=useState(null);
  const [editing,setEditing]=useState(false);
  const [deletePrompt,setDeletePrompt]=useState(false);
  const view=params.get("view")||"all", stage=params.get("status")||"", owner=params.get("owner")||"", source=params.get("source")||"";
  const viewsRef=useRef(null);
  useLayoutEffect(()=>{
    const rail=viewsRef.current;
    const active=rail.querySelector('button[aria-pressed="true"]');
    if(!active){rail.removeAttribute("data-glide");return;}
    const sync=()=>{
      rail.style.setProperty("--glide-x",active.offsetLeft+"px");
      rail.style.setProperty("--glide-y",active.offsetTop+active.offsetHeight-2+"px");
      rail.style.setProperty("--glide-w",active.offsetWidth+"px");
      rail.setAttribute("data-glide","");
    };
    sync();
    const observer=new ResizeObserver(sync);
    observer.observe(rail);
    observer.observe(active);
    return ()=>observer.disconnect();
  },[view]);
  const showMore=more ?? !!source;
  const isNew=canWrite&&params.get("new")==="1";
  const lead=state.leads.find((item)=>item.id===params.get("lead"));
  const showLead=!!lead&&!isNew;
  const possibleSources=distinct([...state.settings.picklists.sources,...state.leads.map((x)=>x.source||"Unspecified")]);
  const possibleOwners=distinct([...state.settings.users.map((x)=>x.name),...state.leads.map((x)=>x.assignedTo)]);
  function update(changes,reset=false) {
    if(reset)setPage(1);
    setParams((current)=>{
      const next=new URLSearchParams(current);
      for(const [key,value] of Object.entries(changes)) value?next.set(key,value):next.delete(key);
      return next;
    },{replace:true});
  }
  const items=state.leads.filter((l)=>{
    if(view==="open" && isClosed(l))return false;
    if(view==="follow-up" && !followUpState(l))return false;
    if(view==="due" && !dueSoon(l))return false;
    if(view==="won" && !isWon(l))return false;
    if(stage && l.status!==stage)return false;
    if(owner && (l.assignedTo||"Unassigned")!==owner)return false;
    if(source && (l.source||"Unspecified")!==source)return false;
    if(!query.trim())return true;
    const needle=query.trim().toLowerCase();
    return [l.company,l.name,l.phone,l.email,l.website,l.altEmail,l.altPhone,leadService(l)].some((value)=>String(value||"").toLowerCase().includes(needle));
  }).sort((a,b)=>{
    if (sort==="name") return leadTitle(a).localeCompare(leadTitle(b));
    if (sort==="follow-up" || (sort==="default" && ["follow-up","due"].includes(view))) return (a.nextFollowUp||"9999").localeCompare(b.nextFollowUp||"9999") || leadTitle(a).localeCompare(leadTitle(b));
    return (b.updatedAt||"").localeCompare(a.updatedAt||"");
  });
  const maxPage=Math.max(1,Math.ceil(items.length/PAGE_SIZE));
  const current=Math.min(pageno,maxPage), start=(current-1)*PAGE_SIZE;
  function closeDetail(){setEditing(false);setDeletePrompt(false);update({lead:null});}
  const dismissForm=()=>{ if (isNew) update({new:null}); else setEditing(false); };
  return <section className="page crm-page">
    <div className="crm-pagehead"><div><p className="eyebrow">Client management</p><h1>Leads</h1><p className="page-subtitle">Manage enquiries, projects, and the next step for each business.</p></div>{canWrite&&<button className="primary icon-button" onClick={()=>update({new:"1",lead:null})}><Icon name="plus" size={17}/> Add lead</button>}</div>
    <section className="crm-panel crm-leads" aria-label="Leads register">
      <div ref={viewsRef} className="crm-views" role="group" aria-label="Lead views">{views.map(([key,label])=><button key={key} type="button" aria-pressed={view===key} className={view===key?"selected":""} onClick={()=>update({view:key==="all"?null:key,status:null,owner:null,source:null},true)}>{label}</button>)}</div>
      <div className="crm-toolbar">
        <label className="crm-search"><Icon name="search" size={18}/><input aria-label="Search leads" value={query} onChange={(e)=>{setPage(1);setQuery(e.target.value);}} placeholder="Search company, contact, or email"/>{query&&<button type="button" className="crm-icon" onClick={()=>{setQuery("");setPage(1);}} aria-label="Clear search"><Icon name="close" size={15}/></button>}</label>
        <Filter label="Stage" empty="All stages" value={stage} options={statusNames(state)} onChange={(value)=>update({status:value},true)}/>
        <Filter label="Owner" empty="All owners" value={owner} options={["Unassigned",...possibleOwners.filter(x=>x!=="Unassigned")]} onChange={(value)=>update({owner:value},true)}/>
        <button className="secondary icon-button" aria-expanded={showMore} aria-controls={showMore ? "crm-extra-filters" : undefined} onClick={()=>setMore(!showMore)}><Icon name="filter" size={16}/> More filters</button>
      </div>
      {showMore&&<div id="crm-extra-filters" className="crm-extra crm-filter-reveal"><Filter label="Source" empty="All sources" value={source} options={possibleSources} onChange={(value)=>update({source:value},true)}/><label className="crm-filter"><span>Sort by</span><select value={sort} onChange={(e)=>{setSort(e.target.value);setPage(1);}}><option value="default">Recommended</option><option value="recent">Recently updated</option><option value="name">Company or contact</option><option value="follow-up">Next follow-up</option></select></label></div>}
      {source&&!showMore&&<div className="crm-extra"><button className="secondary icon-button" onClick={()=>update({source:null},true)}>Source: {source} <Icon name="close" size={14}/></button></div>}
      {items.length ? <div className="crm-lead-list">
        <div className="crm-list-head" aria-hidden="true"><span>Business / contact</span><span>Service</span><span>Stage</span><span>Follow-up</span><span>Owner</span><span /></div>
        <ul>{items.slice(start,start+PAGE_SIZE).map((l)=><li key={l.id}><button className="crm-list-row" onClick={()=>{setEditing(false);setDeletePrompt(false);update({lead:l.id});}} aria-label={"Open "+leadTitle(l)}>
          <span className="crm-identity"><span className="crm-contact-icon" aria-hidden="true">{leadTitle(l).slice(0,2).toUpperCase()}</span><span className="crm-row-names"><strong>{leadTitle(l)}</strong><small>{l.company&&l.name ? l.name : l.email || l.phone || "No contact details"}</small></span></span>
          <span className="crm-service">{leadService(l)||"—"}</span><StatusBadge status={l.status}/><span className={"crm-due "+followUpState(l)}>{formatFollowUp(l)}</span><span className="crm-owner">{l.assignedTo||"Unassigned"}</span><Icon name="chevron" size={17}/>
        </button></li>)}</ul>
      </div> : <div className="crm-empty crm-lead-empty"><span className="crm-tile-icon"><Icon name={state.leads.length?"search":"users"}/></span><strong>{state.leads.length?"No leads match this view":"No business leads yet"}</strong><p>{state.leads.length?"Try a different search or clear your filters.":"Add the first client or website enquiry to your pipeline."}</p>{state.leads.length ? <button className="secondary" onClick={()=>{setQuery("");update({view:null,status:null,owner:null,source:null},true);}}>Reset filters</button> : canWrite&&<button className="primary" onClick={()=>update({new:"1"})}>Add first lead</button>}</div>}
      <div className="crm-pagination"><span role="status">{items.length ? `${start+1}–${Math.min(start+PAGE_SIZE,items.length)} of ${items.length} leads` : "0 leads"}</span>{maxPage>1&&<div><button className="secondary" disabled={current===1} onClick={()=>setPage(current-1)}>Previous</button><button className="secondary" disabled={current===maxPage} onClick={()=>setPage(current+1)}>Next</button></div>}</div>
    </section>
    {showLead&&(!editing||!canWrite)&&<LeadDetail canWrite={canWrite} key={lead.id} lead={lead} onClose={closeDetail} onEdit={()=>setEditing(true)} deleting={deletePrompt} setDeleting={setDeletePrompt} saving={saving} onDelete={async()=>{if(await dispatch({type:"DELETE_LEAD",payload:lead.id}))closeDetail();}}/>}
    {canWrite&&(isNew||(showLead&&editing))&&<LeadFormModal onClose={dismissForm} initial={isNew?null:lead}/>}
  </section>;
}
function Filter({label,value,options,empty,onChange}) {
  return <label className="crm-filter"><span>{label}</span><select aria-label={label} value={value} onChange={(event)=>onChange(event.target.value)}><option value="">{empty}</option>{[...new Set([...options,...(value?[value]:[])])].map((option)=><option value={option} key={option}>{option}</option>)}</select></label>;
}
function LeadDetail({lead,onClose,onEdit,saving,onDelete,deleting,setDeleting,canWrite}) {
  const ref=useRef(null);
  useEffect(()=>{const dialog=ref.current;dialog.showModal();return()=>dialog.close();},[]);
  const address=[lead.city,lead.state].filter(Boolean).join(", ");
  const url=asWebUrl(lead.website);
  const email=typeof lead.email==="string"&&/^[^\s@?&#]+@[^\s@?&#]+$/.test(lead.email) ? lead.email : null;
  return <dialog ref={ref} className="crm-dialog crm-detail" aria-labelledby="detail-title" onCancel={(event)=>{event.preventDefault();if(!saving)onClose();}}>
    <header className="crm-dialog-head"><div><p className="eyebrow">Lead details</p><h2 id="detail-title">{leadTitle(lead)}</h2><p>{lead.company&&lead.name?lead.name:leadService(lead)||"Business enquiry"}</p></div><button className="crm-icon" aria-label="Close lead details" onClick={onClose} disabled={saving}><Icon name="close"/></button></header>
    <div className="crm-dialog-body">
      <dl className="crm-detail-grid"><div><dt>Stage</dt><dd><StatusBadge status={lead.status}/></dd></div><div><dt>Next follow-up</dt><dd>{formatFollowUp(lead)}</dd></div><div><dt>Service needed</dt><dd>{leadService(lead)||"—"}</dd></div><div><dt>Owner</dt><dd>{lead.assignedTo||"Unassigned"}</dd></div><div><dt>Email</dt><dd>{email?<a href={"mailto:"+email}>{email}</a>:lead.email||"—"}</dd></div><div><dt>Phone</dt><dd>{lead.phone||"—"}</dd></div>{url&&<div><dt>Website</dt><dd><a href={url} target="_blank" rel="noreferrer">{new URL(url).hostname} <Icon name="external" size={13}/></a></dd></div>}<div><dt>Source</dt><dd>{lead.source||"—"}</dd></div>{address&&<div><dt>Location</dt><dd>{address}</dd></div>}</dl>
      <div className="crm-note"><h3>Notes</h3><p>{lead.notes||"No notes yet."}</p></div>
      {(lead.altEmail||lead.altPhone||lead.heardFrom)&&<details className="crm-legacy"><summary>Additional contact details</summary><dl className="crm-detail-grid">{lead.altEmail&&<div><dt>Alternate email</dt><dd>{lead.altEmail}</dd></div>}{lead.altPhone&&<div><dt>Alternate phone</dt><dd>{lead.altPhone}</dd></div>}{lead.heardFrom&&<div><dt>Heard from</dt><dd>{lead.heardFrom}</dd></div>}</dl></details>}
      {lead.updatedAt&&<p className="crm-last-updated">Last updated {dateLabel(lead.updatedAt)}</p>}
      {canWrite&&deleting&&<div className="inline-error" role="alert"><strong>Delete this lead?</strong><p>This permanently removes the lead and its notes.</p><button className="danger" onClick={onDelete} disabled={saving}>Delete lead</button><button className="secondary" onClick={()=>setDeleting(false)} disabled={saving}>Keep lead</button></div>}
    </div>
    <footer className="crm-dialog-foot crm-detail-foot">{canWrite?<button className="crm-icon" type="button" aria-label="Delete lead options" onClick={()=>setDeleting(!deleting)} disabled={saving}><Icon name="trash" size={18}/></button>:<span/>}<div><button className="secondary" onClick={onClose} disabled={saving}>Close</button>{canWrite&&<button className="primary icon-button" onClick={onEdit} disabled={saving}><Icon name="pencil" size={16}/> Edit lead</button>}</div></footer>
  </dialog>;
}
