module.exports = {
  title: "Busiest service dates",
  note: "Top ten dates by distinct customers with non-cancelled bookings.",
  section: "Demand",
  columns: ["Day", "Customers", "Visits"],
  roles: ["admin", "provider"],
  history: false,
  run({ rows, group }) {
    return group(
      rows.filter((j) => j.status !== "Cancelled"),
      (j) => j.day,
    )
      .map(([d, g]) => [d, new Set(g.map((j) => j.customer)).size, g.length])
      .sort((a, b) => b[1] - a[1] || b[2] - a[2])
      .slice(0, 10);
  },
};
