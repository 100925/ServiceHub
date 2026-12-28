module.exports = {
  title: "Share of completed value",
  note: "Largest service contributions first. Current list prices in ₹, not payments.",
  section: "Service value",
  columns: ["Service", "Visits", "Value", "Share"],
  roles: ["admin", "customer"],
  history: false,
  run({ done, percent, total, group }) {
    return group(done, (j) => j.item.name)
      .map(([s, g]) => [s, g.length, total(g), percent(total(g), total(done))])
      .sort((a, b) => b[2] - a[2]);
  },
};
