module.exports = {
  title: "Favorite service availability",
  note: "Next seven dates. Non-favorites are marked with zero openings in this view.",
  section: "Availability",
  columns: ["Service", "Available slots", "First opening"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ catalog, available, favorites }) {
    return catalog.map((s) => {
      const free = favorites.includes(s.id) ? available(s.id) : [];
      return [s.name, free.length, free[0] || "None"];
    });
  },
};
