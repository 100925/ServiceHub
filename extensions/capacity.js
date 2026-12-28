module.exports = {
  title: "Capacity by professional",
  note: "Remaining seven-day catalogue capacity, excluding elapsed slots.",
  section: "Availability",
  columns: ["Professional", "Free", "Reserved", "Utilization"],
  roles: ["admin", "provider"],
  history: false,
  run({ today, now, slots, catalog, available, percent }) {
    const count =
      6 * slots.length + slots.filter((t) => today + "T" + t > now).length;
    return catalog.map((s) => {
      const free = available(s.id).length;
      return [s.provider, free, count - free, percent(count - free, count)];
    });
  },
};
