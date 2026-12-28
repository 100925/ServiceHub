module.exports = {
  title: "Parallel staffing demand",
  note: "Upcoming times requiring more than one professional.",
  section: "Demand",
  columns: ["Time", "Providers", "Names"],
  roles: ["admin", "provider"],
  history: false,
  run({ future, appointment, group }) {
    return group(future, (j) => j.appointment)
      .map(([t, g]) => {
        const providers = new Set(g.map((j) => j.item.provider));
        return [t, providers.size, [...providers].join(", ")];
      })
      .filter((row) => row[1] > 1);
  },
};
