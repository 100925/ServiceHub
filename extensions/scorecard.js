module.exports = {
  title: "Provider scorecard",
  note: "Public average and sample size. Unrated services have no score.",
  section: "Reviews",
  columns: ["Provider", "Service", "Ratings", "Average"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ catalog, reviews }) {
    return catalog.map((s) => {
      const g = reviews.filter((r) => r.service === s.id);
      return [
        s.provider,
        s.name,
        g.length,
        g.length
          ? (g.reduce((a, r) => a + r.rating, 0) / g.length).toFixed(2)
          : "—",
      ];
    });
  },
};
