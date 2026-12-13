export function StatusBadge({ status }) {
  const label = status || "Unknown";
  return <span className={`badge badge-${label.toLowerCase().replace(/[^a-z]/g, "")}`}>{label}</span>;
}
