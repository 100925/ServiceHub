module.exports = function scenario() {
  const catalog = [
    { id: 0, name: "Cleaning", provider: "Asha", price: 500 },
    { id: 1, name: "Repair", provider: "Ravi", price: 300 },
  ];
  const jobs = [
    ["2029-12-01T09:00", "Completed", 0, 4],
    ["2029-12-15T11:00", "Completed", 0, null],
    ["2029-12-25T14:00", "Cancelled", 1, null],
    ["2029-12-31T16:00", "Pending", 1, null],
    ["2030-01-01T11:00", "Confirmed", 0, null],
    ["2030-01-01T11:00", "Pending", 1, null],
    ["2030-01-02T14:00", "Confirmed", 0, null],
  ].map(([appointment, status, service, rating], index) => ({
    appointment,
    status,
    service,
    rating,
    id: index + 1,
    customer: "a@example.org",
    address: "Test road",
    review: rating ? "Good" : "",
  }));
  const state = {
    catalog,
    jobs,
    now: "2030-01-01T10:00",
    slots: ["09:00", "11:00", "14:00", "16:00"],
    busy: jobs.filter((j) => j.status !== "Cancelled"),
    favorites: [1],
    reviews: jobs.filter((j) => j.rating),
  };
  const history = [
    [5, "Pending", "2029-12-29 10:00:00", "2030-01-01T09:00"],
    [5, "Pending", "2029-12-30 10:00:00", "2030-01-01T11:00"],
    [5, "Confirmed", "2029-12-31 10:00:00", "2030-01-01T11:00"],
    [3, "Pending", "2029-12-22 10:00:00", "2029-12-25T14:00"],
    [3, "Cancelled", "2029-12-24 10:00:00", "2029-12-25T14:00"],
  ].map(([job, status, happened, appointment]) => ({
    job,
    status,
    happened,
    appointment,
  }));
  return { state, history };
};
