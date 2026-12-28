module.exports = {
  title: "Variation in ratings",
  note: "Population standard deviation for services with at least two responses.",
  section: "Reviews",
  columns: ["Service", "Count", "Deviation", "Range"],
  roles: ["admin"],
  history: false,
  run({ catalog, group, reviews }) {
    return group(reviews, (r) => r.service)
      .filter(([, g]) => g.length > 1)
      .map(([id, g]) => {
        const scores = g.map((r) => r.rating);
        const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
        return [
          catalog[id].name,
          g.length,
          Math.sqrt(
            scores.reduce((a, n) => a + (n - mean) ** 2, 0) / g.length,
          ).toFixed(2),
          Math.max(...scores) - Math.min(...scores),
        ];
      });
  },
};
