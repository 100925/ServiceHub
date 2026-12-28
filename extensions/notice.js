module.exports = {
  title: "Cancellation notice",
  note: "Negative values indicate cancellation after the start. Uses recorded events only. Earlier history may be incomplete.",
  section: "Booking history",
  columns: ["Booking", "Cancelled", "Appointment", "Hours before"],
  roles: ["admin", "provider", "customer"],
  history: true,
  run({ appointment, events }) {
    return [...events.values()]
      .flat()
      .filter((e) => e.status === "Cancelled")
      .map((e) => [
        e.job,
        e.happened,
        e.appointment,
        (
          (Date.parse(e.appointment + "Z") -
            Date.parse(e.happened.replace(" ", "T") + "Z")) /
          3600000
        ).toFixed(1),
      ]);
  },
};
