module.exports = {
  title: "Quarterly demand",
  note: "Calendar quarters using appointment dates, including cancellations.",
  section: "Demand",
  columns: ["Quarter", "Requests", "Completed", "Cancelled"],
  roles: ["admin", "provider"],
  history: false,
  run({ rows, group }) {
    return group(
      rows,
      (j) =>
        j.day.slice(0, 4) + " Q" + Math.ceil(Number(j.day.slice(5, 7)) / 3),
    ).map(([q, g]) => [
      q,
      g.length,
      g.filter((j) => j.status === "Completed").length,
      g.filter((j) => j.status === "Cancelled").length,
    ]);
  },
};
