module.exports = {
  title: "Unknown catalogue references",
  note: "Bookings with a missing service or an invalid catalogue index.",
  section: "Operations checks",
  columns: ["Booking", "Service ID", "Time"],
  roles: ["admin"],
  history: false,
  run({ rows, catalog, appointment }) {
    return rows
      .filter((j) => !Number.isInteger(j.service) || !catalog[j.service])
      .map((j) => [j.id, String(j.service), j.appointment]);
  },
};
