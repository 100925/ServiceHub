module.exports = {
  title: "Rolling 30-day completed value",
  note: "Sum for each completion date and its 29 preceding dates. Current list prices in ₹, not payments.",
  section: "Service value",
  columns: ["Through", "Visits", "Value"],
  roles: ["admin", "customer"],
  history: false,
  run({ done, shift, total, group }) {
    return group(done, (j) => j.day).map(([d]) => {
      const list = done.filter((j) => j.day >= shift(d, -29) && j.day <= d);
      return [d, list.length, total(list)];
    });
  },
};
