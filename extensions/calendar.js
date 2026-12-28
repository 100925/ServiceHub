module.exports = {
  title: "Monthly visit calendar",
  note: "Upcoming dates with times and current confirmation counts.",
  section: "My services",
  columns: ["Date", "Times", "Confirmed", "Pending"],
  roles: ["customer"],
  history: false,
  run({ future, today, group }) {
    return group(
      future.filter((j) => j.day.startsWith(today.slice(0, 7))),
      (j) => j.day,
    ).map(([d, g]) => {
      const n = g.filter((j) => j.status === "Confirmed").length;
      return [
        d,
        g.map((j) => j.time + " " + j.item.name).join(", "),
        n,
        g.length - n,
      ];
    });
  },
};
