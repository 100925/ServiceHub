module.exports = {
  title: "First completed visits by month",
  note: "Counts each account once, in its earliest completed month.",
  section: "Customer activity",
  columns: ["Month", "New customers", "Initial value ₹"],
  roles: ["admin"],
  history: false,
  run({ done, total, group }) {
    const first = group(done, (j) => j.customer).map(([, g]) => g[0]);
    return group(first, (j) => j.day.slice(0, 7)).map(([m, g]) => [
      m,
      g.length,
      total(g),
    ]);
  },
};
