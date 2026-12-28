module.exports = {
  title: "Return after cancellation",
  note: "First later non-cancelled booking for the same account and service by appointment date.",
  section: "Customer activity",
  columns: ["Cancelled ID", "Later ID", "Service", "Days apart"],
  roles: ["admin"],
  history: false,
  run({ rows, appointment }) {
    return rows
      .filter((j) => j.status === "Cancelled")
      .flatMap((j) => {
        const next = rows.find(
          (k) =>
            k.customer === j.customer &&
            k.service === j.service &&
            k.status !== "Cancelled" &&
            k.appointment > j.appointment,
        );
        return next
          ? [
              [
                j.id,
                next.id,
                j.item.name,
                (Date.parse(next.day) - Date.parse(j.day)) / 86400000,
              ],
            ]
          : [];
      });
  },
};
