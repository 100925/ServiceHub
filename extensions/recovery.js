module.exports = {
  title: "Low rating follow-up",
  note: "Completed visits rated one or two stars. No messages are sent.",
  section: "Reviews",
  columns: ["Booking", "Provider", "Stars", "Feedback"],
  roles: ["admin", "provider"],
  history: false,
  run({ done }) {
    return done
      .filter((j) => j.rating && j.rating <= 2)
      .reverse()
      .map((j) => [j.id, j.item.provider, j.rating, j.review || "No comment"]);
  },
};
