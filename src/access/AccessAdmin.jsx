import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { accessDate, accessRpc } from "./access.js";

const states = { pending:"Not started", active:"Active", expired:"Expired" };

export default function AccessAdmin() {
  const [invites,setInvites]=useState(null);
  const [email,setEmail]=useState("");
  const [notice,setNotice]=useState(null);
  const [busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(null);
  const [copied,setCopied]=useState(false);
  const buttonLock=useRef(false);
  const request=useRef(0);
  const signInLink = new URL("/app", window.location.origin).href;
  async function load() {
    const number=++request.current;
    try {
      const data=await accessRpc("leadcrm_list_invites");
      if (number===request.current) setInvites(Array.isArray(data)?data:[]);
    } catch {
      if (number===request.current) setNotice({ error:true, text:"Could not load the invite list. Try reloading." });
    }
  }
  useEffect(() => {
    const handle=request;
    void load();
    return () => { ++handle.current; };
  }, []);
  async function mutate(command, params, success) {
    if (buttonLock.current) return;
    buttonLock.current=true;
    setBusy(true);
    setNotice(null);
    setConfirm(null);
    try {
      await accessRpc(command,params);
      setNotice({ text:success });
      return true;
    } catch (error) {
      setNotice({error:true,text:error.code==="40001" ? "The access date changed. Review the current date before extending again." : "The change wasn’t confirmed. Check the updated list before trying again."});
      return false;
    } finally {
      await load();
      buttonLock.current=false;
      setBusy(false);
    }
  }
  async function approve(event) {
    event.preventDefault();
    const approved=email.trim().toLowerCase();
    if (await mutate("leadcrm_invite",{p_email:approved},"Address approved. Share the sign-in link yourself; no email was sent.")) setEmail("");
  }
  return <section className="page crm-page">
    <div className="crm-pagehead"><div><Link className="crm-text-link" to="/app/settings">← Settings</Link><p className="eyebrow">Owner controls</p><h1>Invites & access</h1><p className="page-subtitle">Approve a Google email, share the sign-in link, and manage expiry dates.</p></div></div>
    <div className="crm-access-grid">
      <section className="crm-panel crm-access-card">
        <h2>Approve an email</h2><p>The 14-day trial starts when this person opens LeadCRM with the approved Google account. Approval does not send an email.</p>
        <form className="crm-access-form" onSubmit={approve}><label className="crm-field"><span>Google email address</span><input type="email" maxLength={254} required value={email} onChange={(e)=>setEmail(e.target.value)} disabled={busy} placeholder="client@example.com" /></label><button className="primary" type="submit" disabled={busy}>Approve email</button></form>
      </section>
      <section className="crm-panel crm-access-card">
        <h2>Share the sign-in link</h2><p>Send it only after you’ve approved the client’s Google address. Emails not on the list cannot open a workspace.</p>
        <div className="crm-access-form"><label className="crm-field"><span>Private workspace entry</span><input readOnly value={signInLink} onFocus={(e)=>e.target.select()} /></label><button className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(signInLink);setCopied(true);}catch{setCopied(false);setNotice({text:"Select and copy the sign-in link from the field."});}}}>{copied?"Copied":"Copy link"}</button></div>
      </section>
    </div>
    {notice && <p className={notice.error?"inline-error":"crm-access-feedback"} role={notice.error?"alert":"status"}>{notice.text}</p>}
    <section className="crm-panel crm-access-card crm-invites">
      <header><div><h2>Approved accounts</h2><p>After you confirm a payment yourself, extend access by one month. LeadCRM does not charge customers.</p></div><button className="secondary" disabled={busy} onClick={load}>Refresh</button></header>
      {!invites ? <p>{notice?.error ? "Invite list unavailable." : "Loading invites…"}</p> : !invites.length ? <p>No approved accounts yet.</p>
        : <ul>{invites.map((invite)=><li key={invite.email}>
          <div><strong>{invite.email}</strong><small>{invite.trial_started_at ? "First sign-in: "+accessDate(invite.trial_started_at) : "Waiting for first Google sign-in"}</small></div>
          <div><span className={"crm-access-chip "+invite.state}>{states[invite.state] || invite.state}</span><small>{invite.ends_at ? "Access ends: "+accessDate(invite.ends_at) : "No start date yet"}</small></div>
          <div>{invite.ends_at && <button className="secondary" disabled={busy} onClick={()=>setConfirm(invite)}>Extend one month</button>}</div>
          {confirm?.email===invite.email&&<div className="crm-extension" role="group" aria-label="Confirm extension"><p>Only confirm once you’ve received payment. This adds one month after the current end date, or from today if the account has expired.</p><button className="primary" disabled={busy} onClick={()=>mutate("leadcrm_extend_invite",{p_email:invite.email,p_expected_ends_at:invite.ends_at},"Access extended by one month.")}>Confirm extension</button><button className="secondary" onClick={()=>setConfirm(null)}>Cancel</button></div>}
        </li>)}</ul>}
    </section>
  </section>;
}
