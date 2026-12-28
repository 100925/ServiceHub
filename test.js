const test = require("node:test");
const assert = require("node:assert/strict");
const createApp = require("./server");
async function fixture(t) {
  const { staff, server } = createApp(":memory:");
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  function client() {
    let cookie = "";
    return async (route, data = {}, expected = 200) => {
      const res = await fetch(
        "http://127.0.0.1:" + server.address().port + "/" + route,
        {
          method: "POST",
          headers: { cookie, "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
      );
      cookie = res.headers.get("set-cookie")?.split(";")[0] || cookie;
      const body = await res.json();
      assert.equal(res.status, expected, JSON.stringify(body));
      return body;
    };
  }
  return { client, staff, server };
}
test("Booking lifecycle and access controls", async (t) => {
  const { client, staff } = await fixture(t);
  const a = client(),
    b = client(),
    provider = client(),
    admin = client();
  const job = {
    service: 0,
    appointment: "2099-01-01T11:00",
    address: "Demo Street",
  };
  await a("book", job, 400);
  await a("register", { email: "a@example.org", password: "example1" });
  await b("register", { email: "b@example.org", password: "example2" });
  await a("book", { ...job, appointment: "2000-01-01T11:00" }, 400);
  await a("book", job);
  await b("book", job, 400);
  assert.equal((await b("state")).jobs.length, 0);
  await b("status", { id: 1, status: "Cancelled" }, 400);
  await a("status", { id: 1, status: "Completed" }, 400);
  await provider("login", { email: "provider", password: staff.provider });
  await provider("status", { id: 1, status: "Confirmed" });
  await provider("status", { id: 1, status: "Completed" });
  await a("review", { id: 1, rating: 5, review: "Great" });
  await a("review", { id: 1, rating: 4, review: "Duplicate" }, 400);
  assert.equal((await b("state")).reviews[0].rating, 5);
  job.service = 1;
  await b("book", job);
  await admin("login", { email: "admin", password: staff.admin });
  await admin("status", { id: 2, status: "Cancelled" });
  await a("book", job);
  assert.equal((await admin("state")).jobs.length, 3);
  await a("logout");
  await a("login", { email: "a@example.org", password: "example1" });
  assert.equal((await a("state")).jobs.length, 2);
  await a("logout");
  assert.equal((await a("state")).jobs.length, 0);
});

test("Signing out removes access to personal bookings", async (t) => {
  const { client } = await fixture(t);
  const user = client();
  await user("register", { email: "first@example.org", password: "sample123" });
  await user("logout");
  assert.equal((await user("state")).me, undefined);
  await user("book", {}, 400);
});

const visit = {
  service: 1,
  appointment: "2098-03-01T09:00",
  address: "Example Street",
};
async function customer(client, email = "demo@example.org") {
  const user = client();
  await user("register", { email, password: "sample123" });
  return user;
}
test("Reject malformed requests without reserving a slot", async (t) => {
  const { client } = await fixture(t);
  const user = await customer(client);
  for (const value of [
    null,
    [],
    { ...visit, address: {} },
    { ...visit, address: ["Example Street"] },
  ]) {
    await user("book", value, 400);
  }
  assert.deepEqual((await user("state")).jobs, []);
});

test("A failed move preserves the original booking", async (t) => {
  const { client } = await fixture(t);
  const a = await customer(client);
  const b = await customer(client, "other@example.org");
  await a("book", visit);
  const appointment = "2098-03-01T11:00";
  await b("book", { ...visit, appointment });
  await a("move", { id: 1, appointment }, 400);
  await b("move", { id: 1, appointment: "2098-03-01T14:00" }, 400);
  assert.equal((await a("state")).jobs[0].appointment, visit.appointment);
  await a("move", { id: 1, appointment: "2098-03-01T14:00" });
  await b("book", visit);
});

test("Favorites are private and repeated saves are safe", async (t) => {
  const { client } = await fixture(t);
  const user = await customer(client);
  for (let i = 0; i < 2; i++)
    await user("favorite", { service: 0, saved: true });
  assert.deepEqual((await user("state")).favorites, [0]);
  assert.deepEqual((await client()("state")).favorites, []);
  await user("favorite", { service: 0, saved: false });
  assert.deepEqual((await user("state")).favorites, []);
});

test("History tracks changes and checks ownership", async (t) => {
  const { client } = await fixture(t);
  const a = await customer(client);
  const b = await customer(client, "second@example.org");
  await a("book", visit);
  await a("status", { id: 1, status: "Cancelled" });
  await b("history", { id: 1 }, 400);
  assert.deepEqual(
    (await a("history", { id: 1 })).map((row) => row.status),
    ["Pending", "Cancelled"],
  );
});

test("Booking again keeps the original cancelled record", async (t) => {
  const { client } = await fixture(t);
  const user = await customer(client);
  await user("book", visit);
  await user("status", { id: 1, status: "Cancelled" });
  await user("book", visit);
  const { jobs } = await user("state");
  assert.deepEqual(
    jobs.map((item) => item.status),
    ["Pending", "Cancelled"],
  );
});

test("Booking tools enforce role access and valid table output", async (t) => {
  const { client, staff } = await fixture(t);
  const visitor = client();
  await visitor("report", { view: "unknown" }, 400);
  const user = await customer(client);
  await user("book", visit);
  const admin = client();
  await admin("login", { email: "admin", password: staff.admin });
  const provider = client();
  await provider("login", { email: "provider", password: staff.provider });
  for (const person of [user, admin, provider]) {
    const state = await person("state");
    for (const plugin of require("./insights").load()) {
      const allowed = plugin.roles.includes(state.me.role);
      assert.equal(
        state.views.some((v) => v.id === plugin.id),
        allowed,
      );
      const report = await person(
        "report",
        { view: plugin.id },
        allowed ? 200 : 400,
      );
      if (allowed) assert.equal(report.title, plugin.title);
    }
  }
});

test("Workspace endpoints enforce the session and booking owner over HTTP", async (t) => {
  const { client } = await fixture(t);
  const guest = client();
  await guest("work", { action: "index" }, 400);
  const owner = await customer(client);
  const other = await customer(client, "outsider@example.org");
  await owner("book", visit);
  const listing = await owner("work", { action: "index" });
  assert.equal(listing.list.length, 1);
  const id = listing.list[0].id;
  await other("work", { action: "detail", id }, 400);
  const data = await owner("work", { action: "detail", id });
  assert.equal(data.revision, 0);
  await owner("work", {
    action: "post",
    id,
    revision: 0,
    time: data.job.appointment,
    status: data.job.status,
    topic: "Scope",
    message: "Demo note",
  });
  assert.equal(
    (await owner("work", { action: "detail", id })).updates.length,
    1,
  );
  await owner("logout");
  await owner("work", { action: "detail", id }, 400);
});
