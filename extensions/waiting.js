module.exports = {
  title: "Time awaiting acceptance",
  note: " Uses recorded events only. Earlier history may be incomplete.",
  section: "Booking history",
  columns: ["Booking", "Service", "Since", "Hours"],
  roles: ["admin", "provider"],
  history: true,
  run({ active, now, events }) {
    return active
      .filter((j) => j.status === "Pending")
      .map((j) => {
        const e = events.get(j.id)?.at(-1);
        const hours = e
          ? Math.floor(
              (Date.parse(now + "Z") -
                Date.parse(e.happened.replace(" ", "T") + "Z")) /
                3600000,
            )
          : null;
        return [j.id, j.item.name, e?.happened || "Unknown", hours ?? "—"];
      });
  },
};
