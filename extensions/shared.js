module.exports = {
  title: "Common openings for all services",
  note: "Times when every service has capacity in the next seven days. Booking remains individual.",
  section: "Availability",
  columns: ["Date", "Available together"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ catalog, available, group }) {
    const free = catalog.map((s) => new Set(available(s.id)));
    return group(
      [...(free[0] || [])].filter((t) => free.every((set) => set.has(t))),
      (t) => t.slice(0, 10),
    ).map(([day, g]) => [day, g.map((t) => t.slice(11)).join(", ")]);
  },
};
