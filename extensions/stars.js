module.exports = {
  title: "Star distribution",
  note: "All public ratings with share of responses.",
  section: "Reviews",
  columns: ["Stars", "Reviews", "Share"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ percent, reviews }) {
    return [5, 4, 3, 2, 1].map((stars) => {
      const n = reviews.filter((r) => r.rating === stars).length;
      return [stars, n, percent(n, reviews.length)];
    });
  },
};
