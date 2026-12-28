module.exports = {
  title: "Schedule changes in minutes",
  note: "Positive values mean the visit moved later. Uses recorded events only. Earlier history may be incomplete.",
  section: "Booking history",
  columns: ["Booking", "Original", "Latest", "Shift in minutes"],
  roles: ["admin", "provider", "customer"],
  history: true,
  run({ appointment, events }) {
    return [...events.values()]
      .filter((g) => g[0].appointment !== g.at(-1).appointment)
      .map((g) => {
        const a = g[0].appointment,
          b = g.at(-1).appointment;
        return [
          g[0].job,
          a,
          b,
          (Date.parse(b + "Z") - Date.parse(a + "Z")) / 60000,
        ];
      });
  },
};
