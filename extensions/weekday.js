module.exports = {
  title: "Demand by weekday",
  note: "Non-cancelled appointments by day of week.",
  section: "Demand",
  columns: ["Day", "Visits", "Share"],
  roles: ["admin", "provider"],
  history: false,
  run({ rows, percent }) {
    const list = rows.filter((j) => j.status !== "Cancelled");
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, i) => {
      const n = list.filter((j) => new Date(j.day).getUTCDay() === i).length;
      return [day, n, percent(n, list.length)];
    });
  },
};
