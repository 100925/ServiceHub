module.exports = {
  title: "Saved service comparisons",
  note: "Saved services ordered by average public rating. Unrated entries appear last.",
  section: "My services",
  columns: ["Service", "Rating", "Count", "Fee ₹"],
  roles: ["customer"],
  history: false,
  run({ catalog, reviews, favorites }) {
    return favorites
      .map((id) => {
        const list = reviews.filter((r) => r.service === id);
        return [
          catalog[id].name,
          list.length
            ? (list.reduce((a, r) => a + r.rating, 0) / list.length).toFixed(1)
            : "New",
          list.length,
          catalog[id].price,
        ];
      })
      .sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0));
  },
};
