module.exports = {
  title: "Provider value statement",
  note: "Completed value and active work by professional. Current list prices in ₹, not payments.",
  section: "Service value",
  columns: ["Provider", "Completed", "Active", "Total listed"],
  roles: ["admin", "provider"],
  history: false,
  run({ rows, active, total, group }) {
    return group(
      rows.filter((j) => j.status !== "Cancelled"),
      (j) => j.item.provider,
    ).map(([name, g]) => [
      name,
      total(g.filter((j) => !j.active)),
      total(g.filter((j) => j.active)),
      total(g),
    ]);
  },
};
