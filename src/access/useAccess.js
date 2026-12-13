import { useCallback, useEffect, useRef, useState } from "react";
import { accessRpc } from "./access.js";

const states = new Set(["owner", "active", "expired", "uninvited"]);

export default function useAccess() {
  const [access, setAccess] = useState(null);
  const [failed, setFailed] = useState(false);
  const generation = useRef(0);
  const reload = useCallback(async () => {
    const sequence = ++generation.current;
    try {
      const result = await accessRpc("leadcrm_access_status");
      if (sequence !== generation.current) return;
      if (!states.has(result?.state)) throw new Error("Unexpected access status");
      setAccess(result);
      setFailed(false);
    } catch {
      if (sequence === generation.current) setFailed(true);
    }
  }, []);
  useEffect(() => {
    const requests = generation;
    void reload();
    const resume = () => { if (document.visibilityState === "visible") void reload(); };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("focus", resume);
    return () => {
      ++requests.current;
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("focus", resume);
    };
  }, [reload]);
  useEffect(() => {
    if (access?.state !== "active" || !access.ends_at) return;
    const serverTime = access.server_now ? Date.parse(access.server_now) : Date.now();
    const wait = Date.parse(access.ends_at) - serverTime;
    const timer = window.setTimeout(reload, Math.min(86400000, Math.max(30000, wait + 800)));
    return () => window.clearTimeout(timer);
  }, [access, reload]);
  return { access, failed, reload };
}
