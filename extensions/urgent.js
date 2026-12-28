module.exports = {
  title: "Pending requests due within 24 hours",
  note: "Unconfirmed requests starting within the next 24 hours.",
  section: "Schedule",
  columns: ["Booking", "Service", "Time", "Status"],
  roles: ["admin", "provider"],
  history: false,
  run({ future, today, now, shift, appointment }) {
    return future
      .filter(
        (j) =>
          j.status === "Pending" &&
          j.appointment <= shift(today, 1) + now.slice(10),
      )
      .map(appointment);
  },
};
