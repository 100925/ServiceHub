module.exports = {
  title: "Changes after a final status",
  note: "Flags transitions after completion or cancellation. Uses recorded events only. Earlier history may be incomplete.",
  section: "Operations checks",
  columns: ["Booking", "Final state", "Later state", "Recorded"],
  roles: ["admin"],
  history: true,
  run({ events }) {
    return [...events.values()].flatMap((g) =>
      g.flatMap((e, i) =>
        i && ["Completed", "Cancelled"].includes(g[i - 1].status)
          ? [[e.job, g[i - 1].status, e.status, e.happened]]
          : [],
      ),
    );
  },
};
