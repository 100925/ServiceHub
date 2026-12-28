module.exports = {
  title: "Simultaneous customer appointments",
  note: "Two or more active services at the same time for one account.",
  section: "Schedule",
  columns: ["Time", "Bookings", "Services"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ future, appointment, group }) {
    return group(future, (j) => j.customer + "|" + j.appointment)
      .filter(([, list]) => list.length > 1)
      .map(([, list]) => [
        list[0].appointment,
        list.map((j) => j.id).join(", "),
        list.map((j) => j.item.name).join(", "),
      ]);
  },
};
