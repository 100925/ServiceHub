module.exports = {
  title: "History and booking differences",
  note: "Compares latest recorded state and time with the booking. Uses recorded events only. Earlier history may be incomplete.",
  section: "Operations checks",
  columns: ["Booking", "Current", "Logged", "Last event"],
  roles: ["admin"],
  history: true,
  run({ rows, appointment, events }) {
    return rows.flatMap((j) => {
      const last = events.get(j.id)?.at(-1);
      return last &&
        (last.status !== j.status || last.appointment !== j.appointment)
        ? [[j.id, j.status, last.status, last.happened]]
        : [];
    });
  },
};
