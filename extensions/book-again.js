module.exports = {
  title: "Repeat visit options",
  note: "Services you completed without a current active request.",
  section: "My services",
  columns: ["Service", "Last completed", "Next free", "Fee ₹"],
  roles: ["customer"],
  history: false,
  run({ active, done, catalog, available, group }) {
    return group(done, (j) => j.service)
      .filter(([id]) => !active.some((j) => j.service === id))
      .map(([id, g]) => [
        catalog[id].name,
        g.at(-1).day,
        available(id)[0] || "Full",
        catalog[id].price,
      ]);
  },
};
