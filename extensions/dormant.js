module.exports = {
  title: "Inactive customer accounts",
  note: "No completed visit in the last 90 days and no upcoming visit. No outreach is sent.",
  section: "Customer activity",
  columns: ["Account", "Last completed", "Visits"],
  roles: ["admin"],
  history: false,
  run({ future, done, today, shift, group }) {
    return group(done, (j) => j.customer)
      .filter(
        ([c, g]) =>
          g.at(-1).day < shift(today, -90) &&
          !future.some((j) => j.customer === c),
      )
      .map(([c, g]) => [c, g.at(-1).day, g.length]);
  },
};
