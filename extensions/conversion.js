module.exports = {
  title: "Closed booking outcomes",
  note: "Completion rate excludes pending and confirmed bookings.",
  section: "Demand",
  columns: ["Service", "Completed", "Cancelled", "Completion rate"],
  roles: ["admin", "provider"],
  history: false,
  run({ rows, active, percent, group }) {
    return group(
      rows.filter((j) => !j.active),
      (j) => j.item.name,
    ).map(([s, g]) => {
      const n = g.filter((j) => j.status === "Completed").length;
      return [s, n, g.length - n, percent(n, g.length)];
    });
  },
};
