module.exports = {
  title: "Rating integrity checks",
  note: "Flags out-of-range stars, ratings before completion and comments without stars.",
  section: "Operations checks",
  columns: ["Booking", "Issue"],
  roles: ["admin"],
  history: false,
  run({ rows }) {
    return rows.flatMap((j) => {
      const issues = [];
      if (j.rating != null) {
        if (!Number.isInteger(j.rating) || j.rating < 1 || j.rating > 5)
          issues.push("Invalid stars");
        if (j.status !== "Completed") issues.push("Visit not complete");
      } else if (j.review?.trim()) issues.push("Missing stars");
      return issues.map((issue) => [j.id, issue]);
    });
  },
};
