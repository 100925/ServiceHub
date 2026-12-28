module.exports = {
  title: "Written feedback coverage",
  note: "Counts comments separately from star-only submissions.",
  section: "Reviews",
  columns: ["Service", "Written", "Stars only", "Written share"],
  roles: ["admin", "provider"],
  history: false,
  run({ catalog, percent, group, reviews }) {
    return group(reviews, (r) => r.service).map(([id, g]) => {
      const n = g.filter((r) => r.review?.trim()).length;
      return [catalog[id].name, n, g.length - n, percent(n, g.length)];
    });
  },
};
