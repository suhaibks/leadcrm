const DAY = 86400000;
const closed = new Set(["converted", "won", "lost", "unqualified", "closed won", "closed lost"]);
export const isClosed = (lead) => closed.has((lead.status || "").trim().toLowerCase());
export const isWon = (lead) => ["converted", "won", "closed won"].includes((lead.status || "").trim().toLowerCase());
export const leadTitle = (lead) => lead.company?.trim() || lead.name?.trim() || "Unnamed lead";
export const leadService = (lead) => lead.service || lead.interestField || "";
export const statusNames = (state) => [...new Set([...state.settings.picklists.statuses, ...state.leads.map((lead) => lead.status).filter(Boolean)])];
export function localDate(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
}
export function dateLabel(value) {
  if (!value) return "";
  const date = new Date(value.length === 10 ? value + "T12:00:00" : value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(undefined,{day:"numeric",month:"short",year:date.getFullYear() === new Date().getFullYear() ? undefined : "numeric"}).format(date);
}
export function followUpState(lead, today = localDate()) {
  if (isClosed(lead)) return "";
  if (!lead.nextFollowUp) return (lead.status || "").toLowerCase() === "follow-up" ? "unscheduled" : "";
  if (lead.nextFollowUp < today) return "overdue";
  if (lead.nextFollowUp === today) return "today";
  return "upcoming";
}
export function dueSoon(lead, today = localDate()) {
  return ["today","overdue","unscheduled"].includes(followUpState(lead,today));
}
export function orderedFollowUps(list) {
  return [...list].sort((a,b) => (a.nextFollowUp || "9999").localeCompare(b.nextFollowUp || "9999") || leadTitle(a).localeCompare(leadTitle(b)));
}
export function formatFollowUp(lead) {
  const state = followUpState(lead);
  if (state === "today") return "Today";
  if (state === "unscheduled") return "Pick a date";
  if (state === "overdue") return "Overdue · " + dateLabel(lead.nextFollowUp);
  return state ? dateLabel(lead.nextFollowUp) : "—";
}
export function wasCreatedRecently(lead) {
  const age = Date.now() - new Date(lead.createdAt).getTime();
  return age >= 0 && age < 7 * DAY;
}
export function asWebUrl(value) {
  if (!value?.trim()) return "";
  const input=value.trim();
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(input) ? input : "https://" + input);
    return ["https:","http:"].includes(url.protocol) && url.hostname.includes(".") && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}
