module.exports = {
  title: "Services you have yet to try",
  note: "Excludes completed and active requests. Sorted by listed price.",
  section: "My services",
  columns: ["Service", "Provider", "Fee ₹", "Next seven days"],
  roles: ["customer"],
  history: false,
  run({ rows, catalog, available }) {
    return catalog
      .filter(
        (s) =>
          !rows.some((j) => j.service === s.id && j.status !== "Cancelled"),
      )
      .sort((a, b) => a.price - b.price)
      .map((s) => [s.name, s.provider, s.price, available(s.id)[0] || "Full"]);
  },
};
