module.exports = {
  title: "Your most used times",
  note: "Time preferences from completed visits. Ties are shown together.",
  section: "My services",
  columns: ["Slot", "Completed", "Share"],
  roles: ["customer"],
  history: false,
  run({ done, percent, group }) {
    const groups = group(done, (j) => j.time);
    const max = Math.max(0, ...groups.map(([, g]) => g.length));
    return groups
      .filter(([, g]) => g.length === max)
      .map(([t, g]) => [t, g.length, percent(g.length, done.length)]);
  },
};
