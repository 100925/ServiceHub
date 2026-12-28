module.exports = {
  title: "Previous service locations",
  note: "Only your own completed visits, grouped by trimmed address.",
  section: "My services",
  columns: ["Address", "Visits", "Last service", "Last date"],
  roles: ["customer"],
  history: false,
  run({ done, group }) {
    return group(done, (j) => j.address.trim().toLowerCase()).map(([, g]) => [
      g.at(-1).address,
      g.length,
      g.at(-1).item.name,
      g.at(-1).day,
    ]);
  },
};
