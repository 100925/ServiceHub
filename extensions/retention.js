module.exports = {
  title: "Repeat customer share",
  note: "Based on completed jobs only.",
  section: "Customer activity",
  columns: ["Customers", "Repeat", "Share"],
  roles: ["admin"],
  history: false,
  run({ done, percent, group }) {
    const clients = group(done, (j) => j.customer);
    const repeat = clients.filter(([, g]) => g.length >= 2).length;
    return [[clients.length, repeat, percent(repeat, clients.length)]];
  },
};
