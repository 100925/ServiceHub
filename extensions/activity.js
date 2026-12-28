module.exports = {
  title: "Daily booking activity",
  note: " Uses recorded events only. Earlier history may be incomplete.",
  section: "Booking history",
  columns: ["Recorded date", "Events", "Distinct visits", "Cancellations"],
  roles: ["admin"],
  history: true,
  run({ group, events }) {
    return group([...events.values()].flat(), (e) => e.happened.slice(0, 10))
      .map(([day, g]) => [
        day,
        g.length,
        new Set(g.map((e) => e.job)).size,
        g.filter((e) => e.status === "Cancelled").length,
      ])
      .sort((a, b) => b[0].localeCompare(a[0]));
  },
};
