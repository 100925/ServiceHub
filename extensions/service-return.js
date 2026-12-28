module.exports = {
  title: "Service loyalty by customer",
  note: "Accounts with more than one completed booking for the same service.",
  section: "Customer activity",
  columns: ["Service", "Customers", "Repeat customers", "Share"],
  roles: ["admin"],
  history: false,
  run({ done, percent, group }) {
    return group(done, (j) => j.item.name).map(([name, g]) => {
      const accounts = group(g, (j) => j.customer);
      const n = accounts.filter(([, list]) => list.length > 1).length;
      return [name, accounts.length, n, percent(n, accounts.length)];
    });
  },
};
