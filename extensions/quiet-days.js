module.exports = {
  title: "Least busy dates",
  note: "Next 14 days ranked by number of free service slots. Today is excluded.",
  section: "Availability",
  columns: ["Day", "Open", "Total"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ today, slots, catalog, available, shift }) {
    const free = catalog.flatMap((s) => available(s.id, 15));
    return Array.from({ length: 14 }, (_, i) => {
      const d = shift(today, i + 1);
      return [
        d,
        free.filter((t) => t.startsWith(d)).length,
        catalog.length * slots.length,
      ];
    }).sort((a, b) => b[1] - a[1]);
  },
};
