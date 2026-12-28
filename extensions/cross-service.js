module.exports = {
  title: "Service combinations",
  note: "Pairs of different services completed by the same account, counted once per account.",
  section: "Customer activity",
  columns: ["Service A", "Service B", "Accounts"],
  roles: ["admin"],
  history: false,
  run({ done, group }) {
    const pairs = group(done, (j) => j.customer).flatMap(([, g]) => {
      const names = [...new Set(g.map((j) => j.item.name))].sort();
      return names.flatMap((a, i) => names.slice(i + 1).map((b) => [a, b]));
    });
    return group(pairs, (p) => p.join("|")).map(([, g]) => [...g[0], g.length]);
  },
};
