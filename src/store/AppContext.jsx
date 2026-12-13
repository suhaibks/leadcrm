import React from "react";
import { cloud } from "../cloud.js";
import { seedState, createBaseState, migrateIfNeeded } from "./seed.js";

const DEMO_KEY = "leadcrm:demo:v1";
const AppContext = React.createContext(null);

function demoState() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return migrateIfNeeded(JSON.parse(raw));
  } catch { /* A fresh demo remains available when storage is blocked. */ }
  return seedState();
}

function emptyState() {
  return createBaseState();
}

function reduce(state, action) {
  switch (action.type) {
    case "ADD_LEAD": {
      const now = new Date().toISOString();
      const lead = { ...action.payload, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
      return { ...state, leads: [lead, ...state.leads] };
    }
    case "UPDATE_LEAD": {
      const { id, patch } = action.payload;
      return { ...state, leads: state.leads.map((lead) =>
        lead.id === id ? { ...lead, ...patch, id, updatedAt: new Date().toISOString() } : lead) };
    }
    case "DELETE_LEAD":
      return { ...state, leads: state.leads.filter((lead) => lead.id !== action.payload) };
    case "SET_SETTINGS":
      return { ...state, settings: action.payload };
    default:
      return state;
  }
}

export function AppProvider({ children, demo, user, canWrite = true }) {
  const id = user?.id;
  const [state, setState] = React.useState(() => demo ? demoState() : null);
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const latest = React.useRef(null);
  const pending = React.useRef(false);
  const generation = React.useRef(0);

  const reload = React.useCallback(async () => {
    const request = ++generation.current;
    setError("");
    if (demo) {
      setState(demoState());
      return;
    }
    if (!cloud || !id) return;
    setState(null);
    latest.current = null;
    try {
      const { data, error } = await cloud.from("leadcrm_workspaces").select("payload,updated_at").eq("user_id", id).maybeSingle();
      if (error) throw error;
      if (request !== generation.current) return;
      if (data && (!Array.isArray(data.payload?.leads) || !data.payload?.settings)) throw new Error("Invalid workspace");
      latest.current = data?.updated_at ?? null;
      setState(data ? migrateIfNeeded(data.payload) : emptyState());
    } catch {
      if (request === generation.current) setError("Couldn’t load your saved workspace. Try reloading.");
    }
  }, [demo, id]);

  React.useEffect(() => {
    const requests = generation;
    if (!demo) reload();
    return () => { ++requests.current; };
  }, [demo, reload]);

  async function dispatch(action) {
    if (!state || !canWrite || pending.current) return false;
    const next = reduce(state, action);
    setError("");
    if (demo) {
      try { localStorage.setItem(DEMO_KEY, JSON.stringify(next)); }
      catch { /* Demo can still be used without browser storage. */ }
      setState(next);
      return true;
    }
    pending.current = true;
    setSaving(true);
    try {
      const version = latest.current;
      const write = version
        ? cloud.from("leadcrm_workspaces").update({ payload: next }).eq("user_id", id).eq("updated_at", version)
        : cloud.from("leadcrm_workspaces").insert({ user_id: id, payload: next });
      const { data, error } = await write.select("updated_at").maybeSingle();
      if (error?.code === "23505" || (!error && !data)) {
        setError("This workspace changed on another tab or device. Reload saved data before retrying.");
        return false;
      }
      if (error) throw error;
      latest.current = data.updated_at;
      setState(next);
      return true;
    } catch {
      setError("Couldn’t confirm the change was saved. Reload to check before retrying.");
      return false;
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return <AppContext.Provider value={{ state, dispatch, ready: Boolean(state), error, reload, saving, canWrite }}>{children}</AppContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- Keep the provider and its consumer hook together.
export function useApp() {
  const ctx = React.useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
