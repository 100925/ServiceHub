module.exports = {
  title: "Weekend appointments",
  note: "Saturday and Sunday availability over the next four weeks.",
  section: "Availability",
  columns: ["Service", "Available slots", "First opening"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ catalog, available }) {
    return catalog.map((s) => {
      const free = available(s.id, 28).filter((t) =>
        [0, 6].includes(new Date(t + "Z").getUTCDay()),
      );
      return [s.name, free.length, free[0] || "None"];
    });
  },
};
