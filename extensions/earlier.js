module.exports = {
  title: "Earlier alternatives for booked visits",
  note: "Earliest free option before each scheduled visit within 30 days. Refresh before moving.",
  section: "Availability",
  columns: ["Booking", "Service", "Current", "Earlier"],
  roles: ["customer"],
  history: false,
  run({ future, available, appointment }) {
    return future.flatMap((j) => {
      const first = available(j.service, 30).find((t) => t < j.appointment);
      return first ? [[j.id, j.item.name, j.appointment, first]] : [];
    });
  },
};
