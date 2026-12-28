module.exports = {
  title: "Today’s visit list",
  note: "Active appointments for the current local date, including earlier slots.",
  section: "Schedule",
  columns: ["Booking", "Service", "Time", "Status"],
  roles: ["admin", "provider", "customer"],
  history: false,
  run({ active, today, appointment }) {
    return active.filter((j) => j.day === today).map(appointment);
  },
};
