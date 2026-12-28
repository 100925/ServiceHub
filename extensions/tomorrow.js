module.exports = {
  title: "Tomorrow’s confirmed visits",
  note: "Use this list to prepare for tomorrow’s accepted visits.",
  section: "Schedule",
  columns: ["Booking", "Service", "Time", "Status"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ future, today, shift, appointment }) {
    return future
      .filter((j) => j.day === shift(today, 1) && j.status === "Confirmed")
      .map(appointment);
  },
};
