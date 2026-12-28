module.exports = {
  title: "April to March annual summary",
  note: "Completed visits grouped by Indian financial year. Current list prices in ₹, not payments.",
  section: "Service value",
  columns: ["Financial year", "Visits", "Value"],
  roles: ["admin", "customer"],
  history: false,
  run({ done, total, group }) {
    return group(
      done,
      (j) =>
        Number(j.day.slice(0, 4)) - (Number(j.day.slice(5, 7)) < 4 ? 1 : 0),
    ).map(([y, g]) => [y + "-" + (y + 1), g.length, total(g)]);
  },
};
