module.exports = {
  title: "My published feedback",
  note: "Completed jobs with your public rating and comment.",
  section: "Reviews",
  columns: ["Date", "Service", "Stars", "Comment"],
  roles: ["customer"],
  history: false,
  run({ done }) {
    return done
      .filter((j) => j.rating)
      .reverse()
      .map((j) => [j.day, j.item.name, j.rating, j.review || "Rating only"]);
  },
};
