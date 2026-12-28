module.exports = {
  title: "Seven-day workload",
  note: "Upcoming appointments grouped by local date. Includes days with no visits.",
  section: "Schedule",
  columns: ["Date", "Pending", "Confirmed", "Listed ₹"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ future, today, shift, total }) {
    return Array.from({ length: 7 }, (_, i) => {
      const day = shift(today, i);
      const list = future.filter((j) => j.day === day);
      const pending = list.filter((j) => j.status === "Pending").length;
      return [day, pending, list.length - pending, total(list)];
    });
  },
};
