module.exports = {
  title: "Open dates in your schedule",
  note: "Next 14 days with no active visit and at least one available service.",
  section: "My services",
  columns: ["Day", "Services available"],
  roles: ["customer"],
  history: false,
  run({ active, catalog, available, group }) {
    return group(
      catalog.flatMap((s) =>
        available(s.id, 14).map((t) => [t.slice(0, 10), s.name]),
      ),
      (r) => r[0],
    )
      .filter(([d]) => !active.some((j) => j.day === d))
      .map(([d, g]) => [d, [...new Set(g.map((r) => r[1]))].join(", ")]);
  },
};
