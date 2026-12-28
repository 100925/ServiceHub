module.exports = {
  title: "Second visit within 30 days",
  note: "Only first visits at least 30 days ago qualify.",
  section: "Customer activity",
  columns: ["Cohort", "Eligible", "Returned", "Rate"],
  roles: ["admin"],
  history: false,
  run({ done, today, shift, percent, group }) {
    const clients = group(done, (j) => j.customer)
      .map(([, g]) => g)
      .filter((g) => g[0].day <= shift(today, -30));
    return group(clients, (g) => g[0].day.slice(0, 7)).map(([m, g]) => {
      const n = g.filter(
        (list) => list[1] && list[1].day <= shift(list[0].day, 30),
      ).length;
      return [m, g.length, n, percent(n, g.length)];
    });
  },
};
