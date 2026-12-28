module.exports = {
  title: "Combined activity timeline",
  note: " Uses recorded events only. Earlier history may be incomplete.",
  section: "Booking history",
  columns: ["Recorded", "Booking", "Status", "Visit"],
  roles: ["admin", "provider", "customer"],
  history: true,
  run({ appointment, events }) {
    return [...events.values()]
      .flat()
      .sort((a, b) => b.happened.localeCompare(a.happened))
      .map((e) => [e.happened, e.job, e.status, e.appointment]);
  },
};
