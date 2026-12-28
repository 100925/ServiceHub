module.exports = {
  title: "Compare available prices",
  note: "Services with availability this week, compared with the lowest listed fee.",
  section: "My services",
  columns: ["Service", "Fee ₹", "Above lowest ₹", "Slots"],
  roles: ["customer"],
  history: false,
  run({ catalog, available }) {
    const options = catalog
      .map((s) => [s, available(s.id).length])
      .filter((pair) => pair[1])
      .sort(([a], [b]) => a.price - b.price);
    return options.map(([s, n]) => [
      s.name,
      s.price,
      s.price - options[0][0].price,
      n,
    ]);
  },
};
