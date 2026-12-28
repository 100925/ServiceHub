module.exports = {
  title: "Monthly value changes",
  note: "Compares completed totals with the preceding calendar month. Current list prices in ₹, not payments.",
  section: "Service value",
  columns: ["Month", "Value", "Previous", "Difference"],
  roles: ["admin"],
  history: false,
  run({ done, shift, total, group }) {
    const groups = new Map(group(done, (j) => j.day.slice(0, 7)));
    return [...groups].map(([m, g]) => {
      const previous = shift(m + "-01", -1).slice(0, 7);
      const before = total(groups.get(previous) || []);
      return [m, total(g), before, total(g) - before];
    });
  },
};
