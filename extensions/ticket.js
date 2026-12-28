module.exports = {
  title: "Typical visit fee",
  note: "Median, range and average of completed fees by month. Current list prices in ₹, not payments.",
  section: "Service value",
  columns: ["Month", "Low", "Median", "Mean", "High"],
  roles: ["admin", "customer"],
  history: false,
  run({ done, total, group }) {
    return group(done, (j) => j.day.slice(0, 7)).map(([m, g]) => {
      const p = g.map((j) => j.item.price).sort((a, b) => a - b);
      const middle =
        (p[Math.floor((p.length - 1) / 2)] + p[Math.floor(p.length / 2)]) / 2;
      return [m, p[0], middle, Math.round(total(g) / g.length), p.at(-1)];
    });
  },
};
