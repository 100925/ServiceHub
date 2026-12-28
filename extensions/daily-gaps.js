module.exports = {
  title: "Open slots between assignments",
  note: "Gaps between the first and last active assignments for a provider over the next week.",
  section: "Availability",
  columns: ["Provider", "Date", "Gap"],
  roles: ["admin", "provider"],
  history: false,
  run({ active, catalog, available, appointment }) {
    return catalog.flatMap((s) =>
      available(s.id).flatMap((t) => {
        const day = t.slice(0, 10);
        const list = active.filter((j) => j.service === s.id && j.day === day);
        return list.some((j) => j.appointment < t) &&
          list.some((j) => j.appointment > t)
          ? [[s.provider, day, t.slice(11)]]
          : [];
      }),
    );
  },
};
