module.exports = {
  title: "Upcoming monthly budget",
  note: "Separate confirmed commitments from pending requests. Current list prices in ₹, not payments.",
  section: "Service value",
  columns: ["Month", "Confirmed", "Pending", "Combined"],
  roles: ["admin", "customer"],
  history: false,
  run({ future, total, group }) {
    return group(future, (j) => j.day.slice(0, 7)).map(([m, g]) => {
      const confirmed = total(g.filter((j) => j.status === "Confirmed"));
      return [m, confirmed, total(g) - confirmed, total(g)];
    });
  },
};
