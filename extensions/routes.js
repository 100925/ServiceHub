module.exports = {
  title: "Repeat stops on the same day",
  note: "Group upcoming bookings by exact address and date to coordinate site access.",
  section: "Schedule",
  columns: ["Date", "Address", "Times", "Providers"],
  roles: ["admin", "provider"],
  history: false,
  run({ future, group }) {
    return group(future, (j) => j.day + "|" + j.address.trim().toLowerCase())
      .filter(([, g]) => g.length > 1)
      .map(([, g]) => [
        g[0].day,
        g[0].address,
        g.map((j) => j.time).join(", "),
        g.map((j) => j.item.provider).join(", "),
      ]);
  },
};
