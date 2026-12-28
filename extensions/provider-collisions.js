module.exports = {
  title: "Provider double bookings",
  note: "Detects overlapping appointments across services assigned to the same person.",
  section: "Operations checks",
  columns: ["Provider", "Time", "Bookings"],
  roles: ["admin"],
  history: false,
  run({ future, appointment, group }) {
    return group(future, (j) => j.item.provider + "|" + j.appointment)
      .filter(([, g]) => g.length > 1)
      .map(([, g]) => [
        g[0].item.provider,
        g[0].appointment,
        g.map((j) => j.id).join(", "),
      ]);
  },
};
