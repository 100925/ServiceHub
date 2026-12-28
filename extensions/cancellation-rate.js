module.exports = {
  title: "Cancellation rates by time",
  note: "Cancelled share of all appointment records per slot.",
  section: "Demand",
  columns: ["Time", "Cancelled", "Total", "Share"],
  roles: ["admin", "provider"],
  history: false,
  run({ rows, percent, group }) {
    return group(rows, (j) => j.time).map(([t, g]) => {
      const n = g.filter((j) => j.status === "Cancelled").length;
      return [t, n, g.length, percent(n, g.length)];
    });
  },
};
