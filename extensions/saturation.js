module.exports = {
  title: "Fully reserved upcoming dates",
  note: "Service dates with every remaining slot occupied within 14 days.",
  section: "Demand",
  columns: ["Date", "Service", "Remaining slots booked"],
  roles: ["admin", "provider"],
  history: false,
  run({ today, now, slots, catalog, available, shift }) {
    return catalog.flatMap((s) => {
      const free = available(s.id, 14);
      return Array.from({ length: 14 }, (_, i) => shift(today, i)).flatMap(
        (d) => {
          const n = slots.filter((t) => d + "T" + t > now).length;
          return n && !free.some((t) => t.startsWith(d))
            ? [[d, s.name, n]]
            : [];
        },
      );
    });
  },
};
