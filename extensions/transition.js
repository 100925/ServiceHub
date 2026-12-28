module.exports = {
  title: "Status transition counts",
  note: "A repeated pending status can reflect a move. Uses recorded events only. Earlier history may be incomplete.",
  section: "Booking history",
  columns: ["From", "To", "Count"],
  roles: ["admin"],
  history: true,
  run({ group, events }) {
    const steps = [...events.values()].flatMap((g) =>
      g.slice(1).map((e, i) => [g[i].status, e.status]),
    );
    return group(steps, (p) => p.join("/")).map(([, g]) => [...g[0], g.length]);
  },
};
