module.exports = {
  title: "Missing history records",
  note: "Older visits can legitimately have no recorded events. Uses recorded events only. Earlier history may be incomplete.",
  section: "Booking history",
  columns: ["Booking", "Appointment", "Status"],
  roles: ["admin"],
  history: true,
  run({ rows, appointment, events }) {
    return rows
      .filter((j) => !events.has(j.id))
      .map((j) => [j.id, j.appointment, j.status]);
  },
};
