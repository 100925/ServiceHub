module.exports = {
  title: "Rescheduling history",
  note: " Uses recorded events only. Earlier history may be incomplete.",
  section: "Booking history",
  columns: ["Booking", "Changed", "From", "To"],
  roles: ["admin", "provider", "customer"],
  history: true,
  run({ appointment, events }) {
    return [...events.values()].flatMap((g) =>
      g.flatMap((e, i) =>
        i && g[i - 1].appointment !== e.appointment
          ? [[e.job, e.happened, g[i - 1].appointment, e.appointment]]
          : [],
      ),
    );
  },
};
