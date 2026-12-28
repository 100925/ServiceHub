module.exports = {
  title: "Future visits marked complete",
  note: "Demo completions before the scheduled start may be intentional. Review before reporting.",
  section: "Operations checks",
  columns: ["Booking", "Time", "Service", "Value ₹"],
  roles: ["admin"],
  history: false,
  run({ done, now, appointment }) {
    return done
      .filter((j) => j.appointment > now)
      .map((j) => [j.id, j.appointment, j.item.name, j.item.price]);
  },
};
