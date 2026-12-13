const paths = {
  mark: "M4 18v-3m5 3v-5m5 5v-8m5 8V5M4 10l5-2 5 1 5-5",
  grid: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm4-3.9a4 4 0 0 1 0 7.8",
  chart: "M3 3v18h18M8 16v-4m5 4V8m5 8V5",
  settings: "M4 7h16M4 17h16M8 4v6m8 4v6",
  chevron: "m9 6 6 6-6 6",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  plus: "M12 5v14M5 12h14",
  target: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zm-5 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0zm-5 0h.01",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zm-10-5v5l3 2",
  check: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM8 12l3 3 5-6",
  storage: "M4 5h16v12H4zM8 21h8m-4-4v4",
  search: "M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0zm-1.7 4.3 5 5",
  filter: "M4 6h16M7 12h10m-7 6h4",
};

export function Icon({ name, size = 19 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
