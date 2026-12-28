module.exports = {
  title: "Confirmed field visit sheet",
  note: "Upcoming accepted appointments in time order. Keep addresses private.",
  section: "Schedule",
  columns: ["Time", "Provider", "Address", "Booking"],
  roles: ["provider"],
  history: false,
  run({ future, appointment }) {
    return future
      .filter((j) => j.status === "Confirmed")
      .map((j) => [j.appointment, j.item.provider, j.address, j.id]);
  },
};
