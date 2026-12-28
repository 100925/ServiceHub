module.exports = {
  title: "Rating trend by visit month",
  note: "Uses appointment month because review submission dates are unavailable.",
  section: "Reviews",
  columns: ["Month", "Ratings", "Mean", "Four or five stars"],
  roles: ["admin", "provider"],
  history: false,
  run({ done, percent, group }) {
    return group(
      done.filter((j) => j.rating),
      (j) => j.day.slice(0, 7),
    ).map(([m, g]) => [
      m,
      g.length,
      (g.reduce((a, j) => a + j.rating, 0) / g.length).toFixed(1),
      percent(g.filter((j) => j.rating >= 4).length, g.length),
    ]);
  },
};
