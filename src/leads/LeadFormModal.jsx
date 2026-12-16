import { useEffect, useRef, useState } from "react";
import { useApp } from "../store/AppContext.jsx";
import { asWebUrl, leadService } from "../lib/pipeline.js";
import { Icon } from "../dashboard/Icon.jsx";

const defaults = ["New website","Website redesign","Landing page","E-commerce","Maintenance","Other"];

export default function LeadFormModal({ onClose, initial }) {
  const { state, dispatch, saving } = useApp();
  const dialog = useRef(null);
  const options = state.settings.picklists;
  const statuses = options.statuses;
  const preferred = state.settings.preferences?.defaultStatus;
  const defaultStatus = statuses.includes(preferred) ? preferred : statuses.includes("New") ? "New" : statuses[0] || "New";
  const [form, setForm] = useState(() => initial ? { ...initial, service: leadService(initial) } : { status: defaultStatus });
  const [error, setError] = useState("");
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  const set = (key,value) => setForm((current) => ({ ...current,[key]:value }));

  async function submit(event) {
    event.preventDefault();
    const company = form.company?.trim() || "";
    const name = form.name?.trim() || "";
    if (!company && !name) { setError("Enter a company or a contact name."); return; }
    const website = asWebUrl(form.website);
    if (form.website?.trim() && !website) { setError("Enter a website such as example.com or leave it blank."); return; }
    setError("");
    const patch = { ...form, company, name, website, email: form.email?.trim() || "", phone: form.phone?.trim() || "" };
    const ok = await dispatch(initial
      ? { type:"UPDATE_LEAD", payload:{id:initial.id,patch} }
      : { type:"ADD_LEAD", payload:patch });
    if (ok) onClose();
    else setError("The save wasn’t confirmed. Copy any unsaved changes before reloading.");
  }
  const title = initial ? "Edit lead" : "Add lead";
  const owners = state.settings.users.filter((owner) => owner.active).map((owner) => owner.name);
  const services = options.services ?? defaults;
  return <dialog ref={dialog} className="crm-dialog crm-lead-form" aria-labelledby="form-title" onCancel={(event)=>{ event.preventDefault(); if (!saving) onClose(); }}>
    <header className="crm-dialog-head"><div><p className="eyebrow">Business pipeline</p><h2 id="form-title">{title}</h2><p>Company or contact name is required. Everything else is optional.</p></div><button type="button" className="crm-icon" aria-label="Close lead form" onClick={onClose} disabled={saving}><Icon name="close" /></button></header>
    <form onSubmit={submit}>
      <div className="crm-dialog-body">
        <fieldset className="crm-form-group"><legend>Company & contact</legend><div className="crm-fields">
          <Field label="Company" value={form.company} change={(value)=>set("company",value)} placeholder="e.g. Northline Coffee" />
          <Field label="Contact name" value={form.name} change={(value)=>set("name",value)} placeholder="e.g. Riley Shah" />
          <Field label="Email" type="email" value={form.email} change={(value)=>set("email",value)} placeholder="name@company.com" />
          <Field label="Phone" type="tel" value={form.phone} change={(value)=>set("phone",value)} />
          <Field label="Website" value={form.website} change={(value)=>set("website",value)} placeholder="company.com" />
        </div></fieldset>
        <fieldset className="crm-form-group"><legend>Opportunity</legend><div className="crm-fields">
          <Select label="Stage" value={form.status || defaultStatus} change={(value)=>set("status",value)} options={statuses.length ? statuses : [defaultStatus]} />
          <Select label="Service needed" value={form.service} change={(value)=>set("service",value)} options={services} empty="Choose a service" />
          <Select label="Source" value={form.source} change={(value)=>set("source",value)} options={options.sources} empty="Choose a source" />
          <Select label="Owner" value={form.assignedTo} change={(value)=>set("assignedTo",value)} options={owners} empty="Unassigned" />
          <Field label="Next follow-up" type="date" value={form.nextFollowUp} change={(value)=>set("nextFollowUp",value)} />
          <label className="crm-field crm-full"><span>Notes</span><textarea value={form.notes || ""} onChange={(event)=>set("notes",event.target.value)} rows="4" placeholder="Scope, next steps, or anything worth remembering" /></label>
        </div></fieldset>
        {error && <p className="inline-error" role="alert">{error}</p>}
      </div>
      <footer className="crm-dialog-foot"><button className="secondary" type="button" onClick={onClose} disabled={saving}>Cancel</button><button className="primary crm-save-progress" type="submit" data-saving={saving} disabled={saving}>{saving ? "Saving…" : initial ? "Save changes" : "Create lead"}</button></footer>
    </form>
  </dialog>;
}

function Field({label, type="text", value, change, placeholder}) {
  return <label className="crm-field"><span>{label}</span><input type={type} value={value || ""} onChange={(event)=>change(event.target.value)} placeholder={placeholder} /></label>;
}

function Select({ label, value, change, options, empty }) {
  const all = [...new Set([...(options ?? []), ...(value ? [value] : [])])];
  return <label className="crm-field"><span>{label}</span><select aria-label={label} value={value || ""} onChange={(event)=>change(event.target.value)}>{empty && <option value="">{empty}</option>}{all.map((option)=><option key={option} value={option}>{option}</option>)}</select></label>;
}
