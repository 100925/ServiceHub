module.exports = {
  title: "Sample-adjusted service ratings",
  note: "Mean with five additional votes at the overall average. Excludes unrated services.",
  section: "Reviews",
  columns: ["Service", "Votes", "Raw", "Adjusted"],
  roles: ["admin"],
  history: false,
  run({ catalog, group, reviews }) {
    const sum = (g) => g.reduce((a, r) => a + r.rating, 0);
    const global = reviews.length ? sum(reviews) / reviews.length : 0;
    return group(reviews, (r) => r.service)
      .map(([id, g]) => [
        catalog[id].name,
        g.length,
        (sum(g) / g.length).toFixed(2),
        ((sum(g) + 5 * global) / (g.length + 5)).toFixed(2),
      ])
      .sort((a, b) => b[3] - a[3]);
  },
};
