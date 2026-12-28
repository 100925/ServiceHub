module.exports = {
  title: "Time between completed visits",
  note: "Average calendar days between consecutive completed visits per returning customer.",
  section: "Customer activity",
  columns: ["Account", "Visits", "Mean days"],
  roles: ["admin"],
  history: false,
  run({ done, group }) {
    return group(done, (j) => j.customer)
      .filter(([, g]) => g.length > 1)
      .map(([c, g]) => [
        c,
        g.length,
        (
          (Date.parse(g.at(-1).day) - Date.parse(g[0].day)) /
          86400000 /
          (g.length - 1)
        ).toFixed(1),
      ]);
  },
};
