const fs = require("node:fs");
const path = require("node:path");

function group(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    const label = key(row);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(row);
  }
  return [...groups];
}
function shift(day, offset) {
  const d = new Date(day + "T00:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
function context(state, history = []) {
  const { catalog, jobs, now, slots, busy } = state;
  const today = now.slice(0, 10);
  const rows = jobs
    .map((job) => ({
      ...job,
      ...{ item: catalog[job.service] },
      day: job.appointment.slice(0, 10),
      time: job.appointment.slice(11),
      active: ["Pending", "Confirmed"].includes(job.status),
    }))
    .sort((a, b) => a.appointment.localeCompare(b.appointment));
  const events = new Map(group(history, (e) => e.job));
  const occupied = new Set(busy.map((j) => j.service + "|" + j.appointment));
  function available(service, days = 7) {
    const times = [];
    for (let i = 0; i < days; i++) {
      for (const time of slots) {
        const stamp = shift(today, i) + "T" + time;
        if (stamp > now && !occupied.has(service + "|" + stamp))
          times.push(stamp);
      }
    }
    return times;
  }
  const total = (list) => list.reduce((sum, j) => sum + j.item.price, 0);
  const appointment = (j) => [
    "#" + j.id,
    j.item.name,
    j.appointment.replace("T", " "),
    j.status,
  ];
  const percent = (n, d) => (d ? Math.round((n * 1000) / d) / 10 + "%" : "—");
  return {
    ...state,
    rows,
    today,
    shift,
    group,
    total,
    events,
    available,
    appointment,
    percent,
    done: rows.filter((j) => j.status === "Completed"),
    active: rows.filter((j) => j.active),
    future: rows.filter((j) => j.active && j.appointment > now),
  };
}
function load() {
  const dir = path.join(__dirname, "extensions");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => /^[a-z0-9-]+\.js$/.test(file))
    .sort()
    .map((file) => ({
      ...require(path.join(dir, file)),
      id: file.slice(0, -3),
    }));
}
function reports(state, db, id, modules = load()) {
  const role = state.me?.role;
  const allowed = modules.filter((m) => m.roles.includes(role));
  if (!id)
    return allowed.map(({ id, title, section }) => ({ id, title, section }));
  const selected = allowed.find((m) => m.id === id);
  if (!selected)
    throw Object.assign(new Error("Report unavailable."), { client: true });
  const history = selected.history
    ? db
        .prepare(
          "SELECT h.* FROM history h JOIN jobs j ON h.job=j.id WHERE ?!='customer' OR j.customer=? ORDER BY h.seq",
        )
        .all(role, state.me.email)
    : [];
  const rows = selected.run(context(state, history));
  if (!rows.every((row) => row.length === selected.columns.length))
    throw Error("Invalid report layout");
  return {
    title: selected.title,
    note: selected.note,
    columns: selected.columns,
    rows,
  };
}
module.exports = { context, load, reports };
