import React from "react";
import { useApp } from "../store/AppContext.jsx";

export default function LeadFormModal({ onClose, initial }) {
  const { state, dispatch, saving } = useApp();
  const dialogRef = React.useRef(null);
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  const [form, setForm] = React.useState(() => initial || { status: "New" });

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const [failed, setFailed] = React.useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!form.name || !form.name.trim()) {
      alert("Name is required");
      return;
    }
    setFailed(false);
    const ok = await dispatch(initial
      ? { type: "UPDATE_LEAD", payload: { id: initial.id, patch: { ...form, name: form.name.trim() } } }
      : { type: "ADD_LEAD", payload: { ...form, name: form.name.trim() } });
    if (ok) onClose();
    else setFailed(true);
  }

  const p = state.settings.picklists;
  const users = state.settings.users.filter((u) => u.active);

  return (
    <dialog ref={dialogRef} className="modal lead-dialog" aria-labelledby="lead-form-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div>
        <div className="modal-header">
          <h3 id="lead-form-title">{initial ? "Edit Lead" : "Add Lead"}</h3>
          <p>Update the details you want to track.</p>
        </div>

        <form onSubmit={submit} className="grid two">
          <Input label="Name" value={form.name || ""} onChange={(v) => set("name", v)} required />
          <Input label="Phone" value={form.phone || ""} onChange={(v) => set("phone", v)} />
          <Input label="Alt. Phone" value={form.altPhone || ""} onChange={(v) => set("altPhone", v)} />
          <Input label="Email" value={form.email || ""} onChange={(v) => set("email", v)} />
          <Input label="Alt. Email" value={form.altEmail || ""} onChange={(v) => set("altEmail", v)} />

          <Select label="Status" value={form.status || "New"} onChange={(v) => set("status", v)} options={p.statuses} />
          <Select label="Qualification" value={form.qualification || ""} onChange={(v) => set("qualification", v)} options={p.qualifications} allowEmpty />
          <Select label="Interest Field" value={form.interestField || ""} onChange={(v) => set("interestField", v)} options={p.interestFields} allowEmpty />
          <Select label="Source" value={form.source || ""} onChange={(v) => set("source", v)} options={p.sources} allowEmpty />
          <Select label="Assigned To" value={form.assignedTo || ""} onChange={(v) => set("assignedTo", v)} options={users.map((u) => u.name)} allowEmpty />

          <Input label="City" value={form.city || ""} onChange={(v) => set("city", v)} />
          <Input label="State" value={form.state || ""} onChange={(v) => set("state", v)} />
          <Input label="Passout Year" type="number" value={form.passoutYear || ""} onChange={(v) => set("passoutYear", v)} />
          <Input label="Heard From" value={form.heardFrom || ""} onChange={(v) => set("heardFrom", v)} />
          <Input label="Notes" textarea value={form.notes || ""} onChange={(v) => set("notes", v)} />

          {failed && <p className="inline-error" role="alert">Could not save this lead. Retry, or copy your changes before closing and reloading the workspace.</p>}
          <div className="modal-actions">
            <button type="button" className="secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="primary" type="submit" disabled={saving}>
              {initial ? "Save" : "Add Lead"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

function Input({ label, value, onChange, required, type = "text", textarea }) {
  return (
    <label className="field">
      <span>
        {label}
        {required && " *"}
      </span>
      {textarea ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} type={type} required={required} />
      )}
    </label>
  );
}

function Select({ label, value, onChange, options, allowEmpty }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {allowEmpty && <option value="">-</option>}
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </label>
  );
}
