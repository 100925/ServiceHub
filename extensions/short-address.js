module.exports = {
  title: "Incomplete service addresses",
  note: "Flags active visits outside the accepted address length without displaying the address.",
  section: "Operations checks",
  columns: ["Booking", "Time", "Characters"],
  roles: ["admin"],
  history: false,
  run({ active, appointment }) {
    return active
      .map((j) => [j.id, j.appointment, j.address?.trim().length || 0])
      .filter((r) => r[2] < 6 || r[2] > 180);
  },
};
