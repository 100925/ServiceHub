module.exports = {
  title: "Visits per account distribution",
  note: "Completed bookings grouped by number of visits per customer.",
  section: "Customer activity",
  columns: ["Visits each", "Accounts", "Total visits"],
  roles: ["admin"],
  history: false,
  run({ done, group }) {
    return group(
      group(done, (j) => j.customer),
      (pair) => pair[1].length,
    )
      .map(([n, g]) => [n, g.length, n * g.length])
      .sort((a, b) => a[0] - b[0]);
  },
};
