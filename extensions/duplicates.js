module.exports = {
  title: "Duplicate active reservations",
  note: "Checks for collisions by service and time, including legacy records.",
  section: "Operations checks",
  columns: ["Service", "Time", "IDs"],
  roles: ["admin"],
  history: false,
  run({ active, appointment, group }) {
    return group(active, (j) => j.service + "|" + j.appointment)
      .filter(([, g]) => g.length > 1)
      .map(([, g]) => [
        g[0].item.name,
        g[0].appointment,
        g.map((j) => j.id).join(", "),
      ]);
  },
};
