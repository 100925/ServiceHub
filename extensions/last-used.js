module.exports = {
  title: "Last visit by service",
  note: "Days since your latest completed visit.",
  section: "My services",
  columns: ["Service", "Last visit", "Days since"],
  roles: ["customer"],
  history: false,
  run({ done, today, group }) {
    return group(done, (j) => j.item.name).map(([s, g]) => [
      s,
      g.at(-1).day,
      (Date.parse(today) - Date.parse(g.at(-1).day)) / 86400000,
    ]);
  },
};
