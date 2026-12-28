const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const createWorkspace = require("../work");
const month = require("../public/month");
const files = require("../public/exports");
const reports = require("../public/insights");
function make(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(`CREATE TABLE jobs(id INTEGER PRIMARY KEY,service INTEGER,appointment TEXT,status TEXT,customer TEXT);
 INSERT INTO jobs VALUES(1,0,'2099-01-01T11:00','Pending','a'),(2,0,'2099-01-02T11:00','Confirmed','b');`);
  const handler = createWorkspace(db, [{ price: 500 }]);
  function as(role, email = role) {
    const me = { role, email };
    function call(action, values = {}) {
      return handler(me, { action, id: 1, ...values });
    }
    function send(action, values = {}) {
      const d = call("detail");
      return call(action, {
        revision: d.revision,
        status: d.job.status,
        time: d.job.appointment,
        ...values,
      });
    }
    return { call, send };
  }
  return {
    db,
    user: as("customer", "a"),
    other: as("customer", "b"),
    provider: as("provider"),
    admin: as("admin"),
  };
}
test("Only the owner can access a customer workspace", (t) => {
  const { other } = make(t);
  assert.throws(() => other.call("detail"), /unavailable/);
  assert.deepEqual(
    other.call("index").list.map((j) => j.id),
    [2],
  );
});
test("Task assignment and stale edit protection", (t) => {
  const { provider, user } = make(t);
  const first = user.call("detail");
  const added = provider.send("task", {
    owner: "provider",
    label: "Bring parts",
  });
  assert.equal(added.tasks.length, 1);
  assert.throws(() => user.send("complete", { task: 1 }), /account/);
  assert.throws(
    () =>
      user.send("post", {
        revision: first.revision,
        message: "Old edit",
        topic: "Timing",
      }),
    /changed/,
  );
  assert.equal(provider.send("complete", { task: 1 }).tasks[0].completed, 1);
  assert.throws(() => provider.send("remove", { task: 1 }), /Completed/);
});
test("A reschedule invalidates stale edits even if status stays pending", (t) => {
  const { user, db } = make(t);
  const { job } = user.call("detail");
  db.exec("UPDATE jobs SET appointment='2099-01-02T09:00' WHERE id=1");
  assert.throws(
    () =>
      user.send("task", {
        owner: "customer",
        label: "Access",
        time: job.appointment,
      }),
    /changed/,
  );
});
test("Notes remain private and do not create shared activity", (t) => {
  const { user, provider } = make(t);
  const d = user.send("personal", {
    memo: "Local",
    pinned: true,
    reminder: "2032-02-29",
  });
  assert.equal(d.updates.length, 0);
  assert.equal(provider.call("detail").personal.memo, "");
  assert.throws(() =>
    user.send("personal", {
      memo: "Bad",
      pinned: true,
      reminder: "2031-02-29",
    }),
  );
  assert.equal(user.call("detail").personal.memo, "Local");
});
test("The read cursor cannot skip later messages", (t) => {
  const { user, provider } = make(t);
  provider.send("post", { topic: "Timing", message: "On time" });
  provider.send("post", { topic: "Access", message: "Gate?" });
  user.call("read", { through: 1 });
  assert.equal(user.call("index").list[0].unread, 1);
  assert.throws(() => user.call("read", { through: 999 }));
  user.call("read", { through: 2 });
  user.call("read", { through: 1 });
  assert.equal(user.call("index").list[0].unread, 0);
});
test("Pagination returns earlier activity without duplicate events", (t) => {
  const { user } = make(t);
  for (let i = 0; i < 53; i++)
    user.send("post", { topic: "Other", message: "Update " + i });
  const page = user.call("detail").updates;
  assert.equal(page.length, 50);
  assert.deepEqual(
    user.call("older", { before: page.at(-1).id }).updates.map((e) => e.id),
    [3, 2, 1],
  );
});
const offer = {
  lines: [{ label: "Pipe", quantity: 3, rupees: 120 }],
  note: "Materials",
};
test("Only customer approval adds a proposed amount", (t) => {
  const { user, provider } = make(t);
  const proposed = provider.send("offer", offer);
  assert.equal(files.breakdown(proposed).combined, 500);
  assert.throws(() => provider.send("offer", offer));
  assert.throws(() =>
    provider.send("decide", { decision: "Accepted", estimate: 1 }),
  );
  const result = user.send("decide", { decision: "Accepted", estimate: 1 });
  assert.equal(files.breakdown(result).combined, 860);
  assert.throws(() =>
    user.send("decide", { decision: "Declined", estimate: 1 }),
  );
});
test("Failed estimate writes are atomic", (t) => {
  const { provider, db } = make(t);
  db.exec(
    "CREATE TRIGGER reject_item BEFORE INSERT ON charges BEGIN SELECT RAISE(ABORT,'Declined'); END;",
  );
  assert.throws(() => provider.send("offer", offer));
  assert.deepEqual(provider.call("detail").estimates, []);
  assert.equal(provider.call("detail").revision, 0);
});
test("Cancelled visits cannot receive estimate decisions", (t) => {
  const { db, provider, user } = make(t);
  provider.send("offer", offer);
  db.exec("UPDATE jobs SET status='Cancelled' WHERE id=1");
  assert.throws(
    () => user.send("decide", { decision: "Accepted", estimate: 1 }),
    /active/,
  );
});
test("Customers own closing and reopening, admins own resolution", (t) => {
  const { admin, provider, user } = make(t);
  user.send("ticket", { reason: "Other", message: "Check timing" });
  const transition = { ticket: 1, next: "Resolved", note: "Checked" };
  assert.throws(() => provider.send("transition", transition));
  assert.throws(() => user.send("transition", transition));
  admin.send("transition", transition);
  user.send("transition", { ticket: 1, next: "Reopened", note: "Still late" });
  admin.send("transition", transition);
  assert.equal(
    user.send("transition", { ticket: 1, next: "Closed", note: "" }).tickets[0]
      .state,
    "Closed",
  );
});
test("Calendar layouts respect leap years and preserve end-of-month boundaries", () => {
  assert.equal(month.offset("2024-01-31", 1), "2024-02-29");
  assert.equal(month.offset("2023-03-31", -1), "2023-02-28");
  assert.equal(month.weeks("2021-02-14").length, 28);
  assert.equal(month.weeks("2024-12-31").length, 42);
});
test("Calendar exports use UTC, omit private details and fold long UTF-8 lines", () => {
  const j = {
    id: 1,
    appointment: "2030-01-01T09:00",
    address: "Private",
    status: "Pending",
    service: 0,
  };
  const ics = files.calendar(
    [j, { ...j, status: "Cancelled" }],
    [{ name: "క".repeat(70), provider: "A,B" }],
  );
  assert.match(ics, /DTSTART:20300101T033000Z/);
  assert.ok(!ics.includes("Private"));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 1);
  assert.ok(ics.split("\r\n").every((s) => Buffer.byteLength(s) <= 75));
});
test("CSV quotes embedded delimiters and neutralizes formula-like strings", () => {
  assert.equal(
    files.csv([["=2+2", 'a"b', "x,y"]]),
    '\ufeff"\'=2+2","a""b","x,y"\r\n',
  );
});
test("Reports compare numeric percentages without reordering input", () => {
  const rows = [["9%"], ["100%"], ["20%"]];
  const selected = reports.transform(rows, {
    column: 0,
    term: "10",
    operator: "min",
    sort: 0,
    desc: false,
  });
  assert.deepEqual(selected, [["20%"], ["100%"]]);
  assert.equal(reports.summary(rows, 0).median, 20);
  assert.equal(reports.page(rows, 10, 2).index, 1);
  assert.equal(rows[0][0], "9%");
});
