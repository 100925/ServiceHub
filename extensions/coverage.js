module.exports = {
  title: "Review response rate",
  note: "Share of completed jobs with ratings.",
  section: "Reviews",
  columns: ["Service", "Rated", "Missing", "Rate"],
  roles: ["admin", "provider"],
  history: false,
  run({ done, percent, group }) {
    return group(done, (j) => j.item.name).map(([s, g]) => {
      const count = g.filter((j) => j.rating).length;
      return [s, count, g.length - count, percent(count, g.length)];
    });
  },
};
