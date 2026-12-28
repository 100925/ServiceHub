module.exports = {
  title: "Completed visit ledger",
  note: "Running value in appointment order. Current list prices in ₹, not payments.",
  section: "Service value",
  columns: ["Date", "Booking", "Service", "Fee", "Running total"],
  roles: ["admin", "customer"],
  history: false,
  run({ done }) {
    let sum = 0;
    return done.map((j) => [
      j.day,
      j.id,
      j.item.name,
      j.item.price,
      (sum += j.item.price),
    ]);
  },
};
