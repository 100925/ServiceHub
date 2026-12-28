module.exports = {
  title: "Earliest service openings",
  note: "First available slot over the next 14 dates including today.",
  section: "Availability",
  columns: ["Service", "Available slots", "First opening"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ catalog, available }) {
    return catalog.map((s) => {
      const free = available(s.id, 14);
      return [s.name, free.length, free[0] || "None"];
    });
  },
};
