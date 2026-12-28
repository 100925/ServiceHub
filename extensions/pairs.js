module.exports = {
  title: "Consecutive free slots",
  note: "Adjacent catalogue slots for the same service and date over the next week. These are separate bookings.",
  section: "Availability",
  columns: ["Service", "Date", "Start", "Next"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ slots, catalog, available }) {
    return catalog.flatMap((s) => {
      const free = available(s.id);
      return free.flatMap((t, i) => {
        const next = free[i + 1];
        return next &&
          next.slice(0, 10) === t.slice(0, 10) &&
          slots.indexOf(next.slice(11)) === slots.indexOf(t.slice(11)) + 1
          ? [[s.name, t.slice(0, 10), t.slice(11), next.slice(11)]]
          : [];
      });
    });
  },
};
