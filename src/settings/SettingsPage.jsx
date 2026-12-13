import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../store/AppContext.jsx";
import "./settings.css";

const serviceDefaults = ["New website", "Website redesign", "Landing page", "E-commerce", "Maintenance", "Other"];
const optionsFor = (picklists, key) => key === "services" ? picklists.services ?? serviceDefaults : picklists[key];
const stageDefaults = ["New", "Qualified", "Converted", "Follow-Up", "Unqualified"];
const fold = (value) => value.trim().toLocaleLowerCase();

function AddOption({ label, placeholder, onAdd, limit = 60, disabled }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function add(event) {
    event.preventDefault();
    const input = value.trim();
    if (!input) return;
    const problem = onAdd(input);
    setError(problem || "");
    if (!problem) setValue("");
  }

  return <form className="st-add" onSubmit={add}>
    <label className="st-field"><span>{label}</span><input value={value} maxLength={limit} placeholder={placeholder}
      onChange={(event) => { setValue(event.target.value); setError(""); }} disabled={disabled} /></label>
    <button type="submit" className="secondary" disabled={!value.trim() || disabled}>Add</button>
    {error && <p className="st-inline-error" role="alert">{error}</p>}
  </form>;
}

function SettingsCard({ id, title, description, children }) {
  return <section className="st-card" id={id} aria-labelledby={id + "-heading"}>
    <div className="st-card-heading"><h2 id={id + "-heading"}>{title}</h2><p>{description}</p></div>
    <div className="st-card-content">{children}</div>
  </section>;
}

function Options({ name, singular, options, used, locked, disabled, onAdd, onRemove }) {
  return <div className="st-options">
    <h3>{name}</h3>
    <ul className="st-list">
      {options.length === 0 && <li className="st-empty">No {name.toLowerCase()} added.</li>}
      {options.map((item, index) => {
        const count = used.get(item) ?? 0;
        const isLocked = locked.has(item);
        return <li key={item + ":" + index}>
          <span>{item}</span>
          <span className="st-item-meta">{count > 0 ? <span>{count} {count === 1 ? "lead" : "leads"}</span> : null}
            {isLocked ? <span className="st-tag">Built-in</span>
              : count > 0 ? <span className="st-tag">In use</span>
              : <button className="st-subtle" type="button" onClick={() => onRemove(index)} aria-label={"Remove " + item} disabled={disabled}>Remove</button>}
          </span>
        </li>;
      })}
    </ul>
    <AddOption label={"New " + singular} placeholder={"Enter a " + singular + " name"} onAdd={onAdd} disabled={disabled} />
  </div>;
}

export default function SettingsPage({ user, demo = !user, onSignOut, isAdmin = false }) {
  const { state, dispatch, saving, canWrite } = useApp();
  const [draft, setDraft] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [exportFeedback, setExportFeedback] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const settings = draft || state.settings;
  const picklists = settings.picklists;
  const owners = settings.users;
  const preferences = settings.preferences ?? {};
  const dirty = Boolean(draft);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const statusLookup = new Map();
  const sourceLookup = new Map();
  const serviceLookup = new Map();
  const ownerLookup = new Map();
  for (const lead of state.leads) {
    statusLookup.set(lead.status, (statusLookup.get(lead.status) ?? 0) + 1);
    sourceLookup.set(lead.source, (sourceLookup.get(lead.source) ?? 0) + 1);
    const service = lead.service || lead.interestField;
    serviceLookup.set(service, (serviceLookup.get(service) ?? 0) + 1);
    ownerLookup.set(lead.assignedTo, (ownerLookup.get(lead.assignedTo) ?? 0) + 1);
  }

  function edit(apply) {
    setFeedback(null);
    setDraft((previous) => apply(previous || state.settings));
  }

  function preference(key, value) {
    edit((current) => ({ ...current, preferences: { ...current.preferences, [key]: value } }));
  }

  function addOption(key, value) {
    if (optionsFor(picklists, key).some((item) => fold(item) === fold(value))) return "That name already exists.";
    edit((current) => ({ ...current, picklists: { ...current.picklists, [key]: [...optionsFor(current.picklists, key), value] } }));
  }

  function removeOption(key, index) {
    edit((current) => {
      const settingsOptions = optionsFor(current.picklists, key);
      const settingValue = settingsOptions[index];
      if (key === "statuses" && (stageDefaults.includes(settingValue) || statusLookup.has(settingValue))) return current;
      if (key === "sources" && sourceLookup.has(settingValue)) return current;
      if (key === "services" && serviceLookup.has(settingValue)) return current;
      const updated = settingsOptions.filter((_, entry) => entry !== index);
      const nextPreferences = {...current.preferences};
      if (key === "statuses" && nextPreferences.defaultStatus === settingValue) delete nextPreferences.defaultStatus;
      return { ...current, picklists: { ...current.picklists, [key]: updated }, preferences: nextPreferences };
    });
  }

  function addOwner(name) {
    if (owners.some((owner) => fold(owner.name) === fold(name))) return "That owner already exists.";
    const id = crypto.randomUUID();
    edit((current) => ({ ...current, users: [...current.users, { id, name, active: true }] }));
  }

  async function save() {
    if (!dirty || saving) return;
    setFeedback(null);
    const payload = { ...settings, preferences: { ...preferences, workspaceName: preferences.workspaceName?.trim() || "" } };
    try {
      const ok = await dispatch({ type: "SET_SETTINGS", payload });
      if (!mounted.current) return;
      if (ok) setDraft(null);
      setFeedback(ok ? { kind: "ok", text: "Settings saved." } : { kind: "error", text: "Settings couldn’t be saved. Your changes are still here." });
    } catch {
      if (mounted.current) setFeedback({ kind: "error", text: "Settings couldn’t be saved. Your changes are still here." });
    }
  }

  function download() {
    setExportFeedback("");
    let url;
    try {
      const date = new Date().toISOString();
      const payload = { format: "leadcrm-workspace", version: 1, exportedAt: date, leads: state.leads, settings: state.settings };
      url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `leadcrm-${demo ? "demo-" : ""}workspace-${date.slice(0, 10)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      setExportFeedback("Download requested. Check your downloads.");
    } catch {
      setExportFeedback("Couldn’t start the download. Try again.");
    } finally {
      if (url) setTimeout(() => URL.revokeObjectURL(url), 15_000);
    }
  }

  async function signOut() {
    if (!onSignOut || signingOut) return;
    setSigningOut(true);
    try { await onSignOut(); }
    catch { setFeedback({ kind: "error", text: "Couldn’t sign out. Try again." }); }
    finally { if (mounted.current) setSigningOut(false); }
  }

  return <section className="page st-page">
    <div className="page-header st-header">
      <div><p className="eyebrow">Workspace administration</p><h1>Settings</h1><p className="page-subtitle">Configure your pipeline and manage your data.</p></div>
      {canWrite&&<div className="st-save">
        <span className="st-save-text" role={feedback?.kind === "error" ? "alert" : "status"}>{feedback?.text || (dirty ? "Unsaved changes" : "")}</span>
        {dirty && <button type="button" className="secondary" disabled={saving || !canWrite} onClick={() => { setDraft(null); setFeedback(null); }}>Discard</button>}
        <button type="button" className="primary" disabled={!dirty || saving} onClick={save}>{saving ? "Saving…" : "Save changes"}</button>
      </div>}
    </div>

    <div className="st-layout">
      <nav className="st-navigation" aria-label="Settings sections">
        <p>In this workspace</p>
        <a href="#workspace-preferences">Preferences</a><a href="#pipeline-settings">Pipeline &amp; services</a>
        <a href="#owner-settings">Lead owners</a><a href="#account-settings">Account &amp; data</a>
      </nav>
      <div className="st-main">
        <SettingsCard id="workspace-preferences" title="Workspace preferences" description="Give your private workspace a name and choose how new leads start.">
          <div className="st-form-grid">
            <label className="st-field"><span>Workspace name</span><input maxLength={70} placeholder="LeadCRM workspace" value={preferences.workspaceName ?? ""}
              onChange={(event) => preference("workspaceName", event.target.value)} disabled={saving || !canWrite} /></label>
            <label className="st-field"><span>Default stage for new leads</span><select value={preferences.defaultStatus ?? ""} disabled={saving || !canWrite}
              onChange={(event) => preference("defaultStatus", event.target.value)}>
              <option value="">Use New when available</option>
              {picklists.statuses.map((stage, index) => <option key={stage + ":" + index} value={stage}>{stage}</option>)}
            </select></label>
          </div>
        </SettingsCard>

        <SettingsCard id="pipeline-settings" title="Pipeline & services" description="Customize how opportunities move through your pipeline, where clients come from, and what you offer. Options in use stay protected.">
          <div className="st-option-grid">
            <Options name="Pipeline stages" singular="stage" options={picklists.statuses} used={statusLookup} locked={new Set(stageDefaults)} disabled={saving || !canWrite}
              onAdd={(value) => addOption("statuses", value)} onRemove={(index) => removeOption("statuses", index)} />
            <Options name="Lead sources" singular="source" options={picklists.sources} used={sourceLookup} locked={new Set()} disabled={saving || !canWrite}
              onAdd={(value) => addOption("sources", value)} onRemove={(index) => removeOption("sources", index)} />
            <Options name="Services offered" singular="service" options={optionsFor(picklists, "services")} used={serviceLookup} locked={new Set()} disabled={saving || !canWrite}
              onAdd={(value) => addOption("services", value)} onRemove={(index) => removeOption("services", index)} />
          </div>
        </SettingsCard>

        <SettingsCard id="owner-settings" title="Lead owners" description="Choose who can be assigned to a lead. Owners are labels, not users with workspace access.">
          <ul className="st-list">
            {owners.length === 0 && <li className="st-empty">No owners added.</li>}
            {owners.map((owner) => <li key={owner.id}>
              <div className="st-owner"><span className="st-avatar" aria-hidden="true">{owner.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div>
                <strong>{owner.name}</strong><span>{ownerLookup.get(owner.name) ?? 0} assigned</span></div></div>
              <label className="st-checkbox"><input type="checkbox" checked={owner.active} disabled={saving || !canWrite} aria-label={owner.name + " active for new assignments"}
                onChange={(event) => { const active = event.target.checked; edit((current) => ({ ...current, users: current.users.map((entry) => entry.id === owner.id ? { ...entry, active } : entry) })); }} /> Active</label>
            </li>)}
          </ul>
          <AddOption label="New owner" placeholder="Enter an owner name" onAdd={addOwner} disabled={saving || !canWrite} />
          <p className="st-hint">An inactive owner can’t be selected for new assignments. Their existing leads stay assigned.</p>
        </SettingsCard>

        <SettingsCard id="account-settings" title="Account & data" description="Manage access and keep a copy of your workspace.">
          <div className="st-account-row">
            <div><h3>{demo ? "Demo workspace" : "Google account"}</h3>
              <p>{demo ? "Changes are stored in this browser. No Google account is connected to the demo." : user?.email || "Signed in with Google."}</p></div>
            {!demo && onSignOut && <button type="button" className="secondary" disabled={signingOut || saving || (canWrite && dirty)} onClick={signOut}>{signingOut ? "Signing out…" : "Sign out"}</button>}
          </div>
          <div className="st-account-row">
            <div><h3>Export workspace</h3><p>Download a JSON copy of your saved leads and settings. The file may contain personal data; store it securely.</p></div>
            <button className="secondary" type="button" disabled={saving} onClick={download}>Download JSON</button>
          </div>
          {exportFeedback && <p className="st-hint" role="status">{exportFeedback}</p>}
          {isAdmin&&<div className="st-account-row"><div><h3>Invites &amp; access</h3><p>Approve trial accounts and extend access after payment.</p></div><Link className="secondary st-link-button" to="/app/settings/access">Manage access</Link></div>}
          <div className="st-account-row">
            <div><h3>Privacy & account deletion</h3><p>See what information is stored and how to request deletion. Signing out does not delete your records.</p></div>
            <a className="secondary st-link-button" href="/privacy#deletion">Account deletion</a>
          </div>
        </SettingsCard>
      </div>
    </div>
  </section>;
}
