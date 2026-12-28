module.exports = {
  title: "Positive comments",
  note: "Public written reviews with at least four stars.",
  section: "Reviews",
  columns: ["Service", "Stars", "Feedback"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ catalog, reviews }) {
    return reviews
      .filter((r) => r.rating >= 4 && r.review?.trim())
      .map((r) => [catalog[r.service].name, r.rating, r.review]);
  },
};
