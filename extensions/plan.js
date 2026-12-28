module.exports = {
  title: "Visits by location",
  note: "Upcoming work at each address with the estimated sum of listed fees.",
  section: "My services",
  columns: ["Address", "Next visit", "Visits", "Estimate ₹"],
  roles: ["customer"],
  history: false,
  run({ future, appointment, total, group }) {
    return group(future, (j) => j.address.trim().toLowerCase()).map(([, g]) => [
      g[0].address,
      g[0].appointment,
      g.length,
      total(g),
    ]);
  },
};
