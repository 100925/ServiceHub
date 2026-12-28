module.exports = {
  title: "Upcoming first visits",
  note: "Customers with upcoming work but no completed service. Earliest appointment shown.",
  section: "Customer activity",
  columns: ["Booking", "Time", "Service", "Upcoming count"],
  roles: ["admin"],
  history: false,
  run({ future, done, appointment, group }) {
    const seen = new Set(done.map((j) => j.customer));
    return group(
      future.filter((j) => !seen.has(j.customer)),
      (j) => j.customer,
    ).map(([, g]) => [g[0].id, g[0].appointment, g[0].item.name, g.length]);
  },
};
