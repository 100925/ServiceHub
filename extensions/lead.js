module.exports = {
  title: "Initial booking lead time",
  note: "Measured in calendar days. Uses recorded events only. Earlier history may be incomplete.",
  section: "Booking history",
  columns: ["Booking", "First request", "Original visit", "Days ahead"],
  roles: ["admin"],
  history: true,
  run({ appointment, events }) {
    return [...events.values()]
      .map((g) => g[0])
      .filter((e) => e.status === "Pending")
      .map((e) => [
        e.job,
        e.happened,
        e.appointment,
        (Date.parse(e.appointment.slice(0, 10)) -
          Date.parse(e.happened.slice(0, 10))) /
          86400000,
      ]);
  },
};
