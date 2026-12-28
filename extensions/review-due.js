module.exports = {
  title: "Visits awaiting a review",
  note: "Completed bookings without a rating, newest first.",
  section: "Schedule",
  columns: ["Booking", "Service", "Time", "Status"],
  roles: ["customer"],
  history: false,
  run({ done, appointment }) {
    return done
      .filter((j) => !j.rating)
      .reverse()
      .map(appointment);
  },
};
