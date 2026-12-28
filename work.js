"use strict";
const categories = [
  "Access",
  "Materials",
  "Timing",
  "Scope",
  "Quality",
  "Other",
];
const reasons = [
  "Late arrival",
  "Incomplete visit",
  "Billing question",
  "Damage",
  "Other",
];
const lifecycle = {
  Open: ["Investigating", "Resolved"],
  Investigating: ["Resolved"],
  Resolved: ["Reopened", "Closed"],
  Reopened: ["Investigating", "Resolved"],
  Closed: [],
};
function setup(db) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS workspaces(
 job INTEGER PRIMARY KEY REFERENCES jobs(id),
 revision INTEGER NOT NULL DEFAULT 0
 );
 CREATE TABLE IF NOT EXISTS updates(
 id INTEGER PRIMARY KEY,
 job INTEGER NOT NULL REFERENCES jobs(id),
 author TEXT NOT NULL,
 kind TEXT NOT NULL,
 summary TEXT NOT NULL,
 created TEXT DEFAULT CURRENT_TIMESTAMP
 );
 CREATE INDEX IF NOT EXISTS update_job ON updates(job,id);
 CREATE TABLE IF NOT EXISTS read_positions(
 job INTEGER NOT NULL,
 viewer TEXT NOT NULL,
 through_id INTEGER NOT NULL,
 PRIMARY KEY(job,viewer)
 );
 CREATE TABLE IF NOT EXISTS checklist(
 id INTEGER PRIMARY KEY,
 job INTEGER NOT NULL REFERENCES jobs(id),
 label TEXT NOT NULL,
 owner TEXT NOT NULL,
 creator TEXT NOT NULL,
 completed INTEGER NOT NULL DEFAULT 0
 );
 CREATE INDEX IF NOT EXISTS checklist_job ON checklist(job);
 CREATE TABLE IF NOT EXISTS estimates(
 id INTEGER PRIMARY KEY,
 job INTEGER NOT NULL REFERENCES jobs(id),
 state TEXT NOT NULL,
 note TEXT NOT NULL,
 created TEXT DEFAULT CURRENT_TIMESTAMP
 );
 CREATE UNIQUE INDEX IF NOT EXISTS pending_estimate ON estimates(job) WHERE state='Offered';
 CREATE INDEX IF NOT EXISTS estimate_job ON estimates(job);
 CREATE TABLE IF NOT EXISTS charges(
 id INTEGER PRIMARY KEY,
 estimate INTEGER NOT NULL REFERENCES estimates(id),
 label TEXT NOT NULL,
 quantity INTEGER NOT NULL,
 rupees INTEGER NOT NULL
 );
 CREATE INDEX IF NOT EXISTS charge_parent ON charges(estimate);
 CREATE TABLE IF NOT EXISTS tickets(
 id INTEGER PRIMARY KEY,
 job INTEGER NOT NULL REFERENCES jobs(id),
 reason TEXT NOT NULL,
 message TEXT NOT NULL,
 state TEXT NOT NULL,
 resolution TEXT DEFAULT '',
 created TEXT DEFAULT CURRENT_TIMESTAMP
 );
 CREATE INDEX IF NOT EXISTS ticket_job ON tickets(job);
 CREATE TABLE IF NOT EXISTS bookmarks(
 viewer TEXT NOT NULL,job INTEGER NOT NULL,
 pinned INTEGER DEFAULT 0,
 reminder TEXT DEFAULT '',
 memo TEXT DEFAULT '',
 PRIMARY KEY(viewer,job)
 );
 `);
}
function requireValue(condition, message) {
  if (!condition) throw Object.assign(new Error(message), { client: true });
}
function string(value, max, optional = false) {
  requireValue(typeof value === "string", "Enter text.");
  const result = value.trim();
  requireValue(
    (optional || result.length > 0) && result.length <= max,
    "Check the text length.",
  );
  return result;
}
function integer(value, max = Number.MAX_SAFE_INTEGER) {
  requireValue(
    Number.isSafeInteger(value) && value > 0 && value <= max,
    "Enter a positive whole number within the allowed range.",
  );
  return value;
}
function choice(value, list) {
  requireValue(list.includes(value), "Choose a valid option.");
  return value;
}
function during(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const value = fn();
    db.exec("COMMIT");
    return value;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
function workspace(db, catalog) {
  setup(db);
  const get = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  function overview(me) {
    const list = all(
      `SELECT j.id, j.appointment, j.service, j.status,
 coalesce(b.pinned,0) AS pinned,
 coalesce(b.reminder,'') AS reminder,
 (SELECT count(*) FROM updates u WHERE u.job=j.id AND u.author<>?
 AND u.id>coalesce(r.through_id,0)) AS unread,
 (SELECT count(*) FROM checklist c WHERE c.job=j.id AND c.completed=0 AND c.owner=?) AS tasks,
 (SELECT count(*) FROM tickets t WHERE t.job=j.id AND t.state<>'Closed') AS tickets,
 (SELECT count(*) FROM estimates e WHERE e.job=j.id AND e.state='Offered') AS offers
 FROM jobs j
 LEFT JOIN bookmarks b ON b.job=j.id AND b.viewer=?
 LEFT JOIN read_positions r ON r.job=j.id AND r.viewer=?
 WHERE ?<>'customer' OR j.customer=?
 ORDER BY pinned DESC, j.appointment, j.id`,
      me.role,
      me.role,
      me.email,
      me.email,
      me.role,
      me.email,
    );
    return { list, viewer: me.email };
  }
  function details(job, me) {
    const id = job.id;
    const revision =
      get("SELECT revision FROM workspaces WHERE job=?", id)?.revision || 0;
    const tasks = all("SELECT * FROM checklist WHERE job=? ORDER BY id", id);
    const estimates = all(
      "SELECT * FROM estimates WHERE job=? ORDER BY id DESC",
      id,
    );
    const lines = all(
      `SELECT c.* FROM charges c JOIN estimates e ON e.id=c.estimate
 WHERE e.job=? ORDER BY c.id`,
      id,
    );
    const items = new Map();
    for (const row of lines) {
      if (!items.has(row.estimate)) items.set(row.estimate, []);
      items.get(row.estimate).push(row);
    }
    for (const e of estimates) {
      e.lines = items.get(e.id) || [];
      e.total = e.lines.reduce(
        (sum, line) => sum + line.quantity * line.rupees,
        0,
      );
    }
    const tickets = all(
      "SELECT * FROM tickets WHERE job=? ORDER BY id DESC",
      id,
    );
    const updates = all(
      "SELECT * FROM updates WHERE job=? ORDER BY id DESC LIMIT 50",
      id,
    );
    const personal = get(
      "SELECT pinned,reminder,memo FROM bookmarks WHERE viewer=? AND job=?",
      me.email,
      id,
    ) || { pinned: 0, reminder: "", memo: "" };
    return {
      viewer: me.email,
      revision,
      job,
      tasks,
      estimates,
      tickets,
      updates,
      personal,
      categories,
      reasons,
      lifecycle,
      base: catalog[job.service].price,
    };
  }
  function mutate(me, job, input) {
    const { id, status } = job;
    const role = me.role;
    const actor = (...allowed) =>
      requireValue(
        allowed.includes(role),
        "This action is not available for your account.",
      );
    const active = () =>
      requireValue(
        ["Pending", "Confirmed"].includes(status),
        "This booking is no longer active.",
      );
    const record = (kind, summary) =>
      run(
        "INSERT INTO updates(job,author,kind,summary) VALUES(?,?,?,?)",
        id,
        role,
        kind,
        summary,
      );
    const revision =
      get("SELECT revision FROM workspaces WHERE job=?", id)?.revision || 0;
    requireValue(
      input.revision === revision &&
        input.status === status &&
        input.time === job.appointment,
      "Booking changed. Refresh before saving.",
    );
    switch (input.action) {
      case "post": {
        const topic = choice(input.topic, categories);
        const message = string(input.message, 600);
        record(topic, message);
        break;
      }
      case "task": {
        active();
        const label = string(input.label, 120);
        const owner = choice(input.owner, ["customer", "provider"]);
        if (role === "customer") actor(owner);
        const count = get(
          "SELECT count(*) AS n FROM checklist WHERE job=?",
          id,
        ).n;
        requireValue(count < 30, "Each booking supports up to 30 tasks.");
        run(
          "INSERT INTO checklist(job,label,owner,creator) VALUES(?,?,?,?)",
          id,
          label,
          owner,
          role,
        );
        record("Task added", owner + " · " + label);
        break;
      }
      case "complete":
      case "remove": {
        active();
        const task = get(
          "SELECT * FROM checklist WHERE id=? AND job=?",
          integer(input.task),
          id,
        );
        requireValue(task, "Task unavailable.");
        if (input.action === "remove") {
          actor(task.creator, "admin");
          requireValue(!task.completed, "Completed tasks cannot be removed.");
          run("DELETE FROM checklist WHERE id=?", task.id);
          record("Task removed", task.label);
        } else {
          actor(task.owner, "admin");
          run(
            "UPDATE checklist SET completed=? WHERE id=?",
            task.completed ? 0 : 1,
            task.id,
          );
          record(
            task.completed ? "Task reopened" : "Task completed",
            task.label,
          );
        }
        break;
      }
      case "offer": {
        actor("provider");
        active();
        requireValue(
          Array.isArray(input.lines) &&
            input.lines.length >= 1 &&
            input.lines.length <= 8,
          "Add between one and eight items.",
        );
        requireValue(
          !get("SELECT id FROM estimates WHERE job=? AND state='Offered'", id),
          "Withdraw the current offer first.",
        );
        const note = string(input.note, 200, true);
        const lines = input.lines.map((line) => {
          requireValue(line && typeof line === "object", "Invalid line item.");
          return {
            label: string(line.label, 80),
            quantity: integer(line.quantity, 100),
            rupees: integer(line.rupees, 100000),
          };
        });
        const sum = lines.reduce((n, r) => n + r.rupees * r.quantity, 0);
        requireValue(sum <= 1000000, "Estimate exceeds the demo limit.");
        const parent = run(
          "INSERT INTO estimates(job,state,note) VALUES(?,'Offered',?)",
          id,
          note,
        ).lastInsertRowid;
        for (const line of lines)
          run(
            "INSERT INTO charges(estimate,label,quantity,rupees) VALUES(?,?,?,?)",
            parent,
            line.label,
            line.quantity,
            line.rupees,
          );
        record(
          "Estimate offered",
          "#" + parent + " · ₹" + sum + " in additional charges",
        );
        break;
      }
      case "decide": {
        active();
        const next = choice(input.decision, [
          "Accepted",
          "Declined",
          "Withdrawn",
        ]);
        actor(next === "Withdrawn" ? "provider" : "customer");
        const result = run(
          "UPDATE estimates SET state=? WHERE id=? AND job=? AND state='Offered'",
          next,
          integer(input.estimate),
          id,
        );
        requireValue(
          result.changes === 1,
          "This estimate is no longer available.",
        );
        record("Estimate " + next.toLowerCase(), "#" + input.estimate);
        break;
      }
      case "ticket": {
        actor("customer");
        const reason = choice(input.reason, reasons);
        const message = string(input.message, 500);
        requireValue(
          !get("SELECT id FROM tickets WHERE job=? AND state!='Closed'", id),
          "Close the current case first.",
        );
        const result = run(
          "INSERT INTO tickets(job,reason,message,state) VALUES(?,?,?,'Open')",
          id,
          reason,
          message,
        );
        record(
          "Support case opened",
          "#" + result.lastInsertRowid + " · " + reason,
        );
        break;
      }
      case "transition": {
        const ticket = get(
          "SELECT * FROM tickets WHERE id=? AND job=?",
          integer(input.ticket),
          id,
        );
        requireValue(ticket, "Case unavailable.");
        const next = choice(input.next, lifecycle[ticket.state]);
        actor(["Reopened", "Closed"].includes(next) ? "customer" : "admin");
        const note = string(
          input.note,
          400,
          !["Resolved", "Reopened"].includes(next),
        );
        const answer = next === "Resolved" ? note : ticket.resolution;
        run(
          "UPDATE tickets SET state=?,resolution=? WHERE id=?",
          next,
          answer,
          ticket.id,
        );
        record("Case " + next.toLowerCase(), "#" + ticket.id + " " + note);
        break;
      }
      case "personal": {
        const memo = string(input.memo, 500, true);
        const reminder = string(input.reminder, 10, true);
        if (reminder) {
          requireValue(
            /^\d{4}-\d\d-\d\d$/.test(reminder) &&
              Number.isFinite(Date.parse(reminder)) &&
              new Date(reminder).toISOString().slice(0, 10) === reminder,
            "Invalid reminder date.",
          );
        }
        requireValue(typeof input.pinned === "boolean", "Invalid pin setting.");
        run(
          `INSERT INTO bookmarks(viewer,job,pinned,reminder,memo) VALUES(?,?,?,?,?)
 ON CONFLICT(viewer,job) DO UPDATE SET pinned=excluded.pinned,reminder=excluded.reminder,memo=excluded.memo`,
          me.email,
          id,
          Number(input.pinned),
          reminder,
          memo,
        );
        break;
      }
      default:
        requireValue(false, "Unknown booking action.");
    }
    run(
      "INSERT INTO workspaces(job,revision) VALUES(?,1) ON CONFLICT(job) DO UPDATE SET revision=revision+1",
      id,
    );
  }
  return function handle(me, input) {
    requireValue(me, "Sign in first.");
    if (input.action === "index") return overview(me);
    const id = integer(input.id);
    return during(db, () => {
      const job = get("SELECT * FROM jobs WHERE id=?", id);
      requireValue(
        job && (me.role !== "customer" || job.customer === me.email),
        "Booking unavailable.",
      );
      if (input.action === "read") {
        const through = integer(input.through);
        requireValue(
          get("SELECT id FROM updates WHERE job=? AND id=?", id, through),
          "Update unavailable.",
        );
        run(
          `INSERT INTO read_positions(job,viewer,through_id) VALUES(?,?,?)
 ON CONFLICT(job,viewer) DO UPDATE SET through_id=max(through_id,excluded.through_id)`,
          id,
          me.email,
          through,
        );
      } else if (input.action === "older") {
        return {
          viewer: me.email,
          updates: all(
            "SELECT * FROM updates WHERE job=? AND id<? ORDER BY id DESC LIMIT 50",
            id,
            integer(input.before),
          ),
        };
      } else if (input.action !== "detail") mutate(me, job, input);
      return details(job, me);
    });
  };
}
module.exports = workspace;
