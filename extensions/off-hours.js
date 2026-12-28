module.exports = {
  title: "Visits outside catalogue hours",
  note: "Active appointments with a start time absent from the current slot list.",
  section: "Operations checks",
  columns: ["Booking", "Date", "Time"],
  roles: ["admin"],
  history: false,
  run({ active, slots }) {
    return active
      .filter((j) => !slots.includes(j.time))
      .map((j) => [j.id, j.day, j.time]);
  },
};
