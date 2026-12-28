module.exports = {
  title: "Unexpected booking statuses",
  note: "Statuses outside the current booking lifecycle need manual review.",
  section: "Operations checks",
  columns: ["Booking", "Status", "Time"],
  roles: ["admin"],
  history: false,
  run({ rows, appointment }) {
    const valid = new Set(["Pending", "Confirmed", "Completed", "Cancelled"]);
    return rows
      .filter((j) => !valid.has(j.status))
      .map((j) => [j.id, j.status || "Missing", j.appointment]);
  },
};
