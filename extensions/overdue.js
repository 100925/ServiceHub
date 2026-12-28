module.exports = {
  title: "Unresolved past appointments",
  note: "Active bookings whose scheduled start has passed. Check before taking action.",
  section: "Schedule",
  columns: ["Booking", "Service", "Time", "Status"],
  roles: ["admin", "provider"],
  history: false,
  run({ active, now, appointment }) {
    return active.filter((j) => j.appointment < now).map(appointment);
  },
};
