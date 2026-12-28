module.exports = {
  title: "Favorite service estimate",
  note: "One visit per saved service, cheapest first. Current list prices in ₹, not payments.",
  section: "Service value",
  columns: ["Service", "Provider", "Fee", "Cumulative"],
  roles: ["customer"],
  history: false,
  run({ catalog, favorites }) {
    let sum = 0;
    return catalog
      .filter((s) => favorites.includes(s.id))
      .sort((a, b) => a.price - b.price)
      .map((s) => [s.name, s.provider, s.price, (sum += s.price)]);
  },
};
