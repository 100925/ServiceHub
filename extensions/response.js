module.exports = {
  title: "Confirmation turnaround",
  note: " Uses recorded events only. Earlier history may be incomplete.",
  section: "Booking history",
  columns: ["Booking", "Requested", "Confirmed", "Minutes"],
  roles: ["admin", "provider"],
  history: true,
  run({ events }) {
    return [...events.values()].flatMap((g) =>
      g.flatMap((e, i) => {
        const p = g[i - 1];
        if (e.status !== "Confirmed" || p?.status !== "Pending") return [];
        const stamp = (x) => Date.parse(x.happened.replace(" ", "T") + "Z");
        return [
          [
            e.job,
            p.happened,
            e.happened,
            Math.round((stamp(e) - stamp(p)) / 60000),
          ],
        ];
      }),
    );
  },
};
