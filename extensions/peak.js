module.exports = {
  title: "Peak appointment times",
  note: "All appointment requests by time, including cancelled bookings.",
  section: "Demand",
  columns: ["Time", "Requests", "Active", "Cancelled"],
  roles: ["admin", "provider"],
  history: false,
  run({ rows, active, slots }) {
    return slots
      .map((t) => {
        const g = rows.filter((j) => j.time === t);
        return [
          t,
          g.length,
          g.filter((j) => j.active).length,
          g.filter((j) => j.status === "Cancelled").length,
        ];
      })
      .sort((a, b) => b[1] - a[1]);
  },
};
