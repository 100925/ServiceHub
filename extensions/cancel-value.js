module.exports = {
  title: "Cancelled service value",
  note: "Listed value of cancelled bookings, grouped by service. Current list prices in ₹, not payments.",
  section: "Service value",
  columns: ["Service", "Count", "Value", "Share of cancellations"],
  roles: ["admin"],
  history: false,
  run({ rows, percent, total, group }) {
    const list = rows.filter((j) => j.status === "Cancelled");
    return group(list, (j) => j.item.name).map(([s, g]) => [
      s,
      g.length,
      total(g),
      percent(total(g), total(list)),
    ]);
  },
};
