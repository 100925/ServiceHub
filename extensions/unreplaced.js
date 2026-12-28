module.exports = {
  title: "Cancelled visits without a replacement",
  note: "No later non-cancelled appointment for the same customer and service.",
  section: "Schedule",
  columns: ["Booking", "Service", "Time", "Status"],
  roles: ["customer"],
  history: false,
  run({ rows, appointment }) {
    return rows
      .filter(
        (j) =>
          j.status === "Cancelled" &&
          !rows.some(
            (k) =>
              k.customer === j.customer &&
              k.service === j.service &&
              k.appointment > j.appointment &&
              k.status !== "Cancelled",
          ),
      )
      .map(appointment);
  },
};
