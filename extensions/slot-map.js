module.exports = {
  title: "Same-day availability by time",
  note: "Remaining times today and which providers are free.",
  section: "Availability",
  columns: ["Time", "Free", "Providers"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ today, now, slots, catalog, available }) {
    return slots
      .filter((t) => today + "T" + t > now)
      .map((t) => {
        const free = catalog.filter((s) =>
          available(s.id, 1).includes(today + "T" + t),
        );
        return [
          t,
          free.length,
          free.map((s) => s.provider).join(", ") || "Full",
        ];
      });
  },
};
