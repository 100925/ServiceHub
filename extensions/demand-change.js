module.exports = {
  title: "Four-week demand comparison",
  note: "Non-cancelled appointments in two consecutive 28-day periods ending yesterday.",
  section: "Demand",
  columns: ["Service", "Recent", "Prior", "Change"],
  roles: ["admin", "provider"],
  history: false,
  run({ rows, today, catalog, shift }) {
    return catalog.map((s) => {
      const list = rows.filter(
        (j) =>
          j.service === s.id &&
          j.status !== "Cancelled" &&
          j.day < today &&
          j.day >= shift(today, -56),
      );
      const current = list.filter((j) => j.day >= shift(today, -28)).length;
      return [
        s.name,
        current,
        list.length - current,
        2 * current - list.length,
      ];
    });
  },
};
