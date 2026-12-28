module.exports = {
  title: "Weekly completions",
  note: "Completed work by Monday start date and distinct professionals.",
  section: "Demand",
  columns: ["Week starting", "Visits", "Providers", "Value ₹"],
  roles: ["admin", "provider"],
  history: false,
  run({ done, shift, total, group }) {
    return group(done, (j) =>
      shift(j.day, -((new Date(j.day).getUTCDay() + 6) % 7)),
    ).map(([d, g]) => [
      d,
      g.length,
      new Set(g.map((j) => j.item.provider)).size,
      total(g),
    ]);
  },
};
