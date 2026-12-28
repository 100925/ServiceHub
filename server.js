const http = require("node:http");
const { DatabaseSync } = require("node:sqlite");
const { randomBytes, scryptSync, timingSafeEqual } = require("node:crypto");
const { readFileSync } = require("node:fs");
const path = require("node:path");

const catalog = [
  ["Home cleaning", "Kitchen, floors and surfaces", 899, "Asha"],
  ["Plumbing", "Leaks, taps and drain repairs", 349, "Ravi"],
  ["Electrical", "Switches, sockets and lights", 299, "Kiran"],
  ["AC service", "Filter wash and cooling check", 599, "Imran"],
  ["Carpentry", "Doors, hinges and furniture", 449, "Vijay"],
  ["Appliance repair", "Washer and fridge diagnosis", 399, "Meera"],
].map(([name, detail, price, provider], id) => ({
  id,
  name,
  detail,
  price,
  provider,
}));
const slots = ["09:00", "11:00", "14:00", "16:00"];
const token = () => randomBytes(24).toString("hex");
function check(ok, message) {
  if (!ok) throw Object.assign(new Error(message), { client: true });
}
function indiaTime() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16);
}
function validateTime(appointment) {
  check(
    typeof appointment === "string" &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(appointment) &&
      slots.includes(appointment.slice(11)) &&
      appointment > indiaTime() &&
      Number.isFinite(Date.parse(appointment + "Z")) &&
      new Date(appointment + "Z").toISOString().slice(0, 16) === appointment,
    "Select a future appointment in IST.",
  );
}
function createApp(file = path.join(__dirname, "servicehub.db")) {
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,salt TEXT,hash BLOB);
    CREATE TABLE IF NOT EXISTS jobs(
      id INTEGER PRIMARY KEY,customer TEXT,service INTEGER,appointment TEXT,
      address TEXT,status TEXT DEFAULT 'Pending',rating INTEGER,review TEXT);
    CREATE TABLE IF NOT EXISTS favorites(
      customer TEXT NOT NULL, service INTEGER NOT NULL,
      PRIMARY KEY(customer,service));
    CREATE TABLE IF NOT EXISTS history(
      seq INTEGER PRIMARY KEY, job INTEGER, happened TEXT, status TEXT, appointment TEXT);
    CREATE INDEX IF NOT EXISTS history_job ON history(job,seq);
    CREATE TRIGGER IF NOT EXISTS job_created AFTER INSERT ON jobs BEGIN
      INSERT INTO history(job,happened,status,appointment)
      VALUES(new.id,datetime('now','+330 minutes'),new.status,new.appointment);
    END;
    CREATE TRIGGER IF NOT EXISTS job_updated AFTER UPDATE OF status,appointment ON jobs BEGIN
      INSERT INTO history(job,happened,status,appointment)
      VALUES(new.id,datetime('now','+330 minutes'),new.status,new.appointment);
    END;
    CREATE UNIQUE INDEX IF NOT EXISTS occupied ON jobs(service,appointment)
      WHERE status <> 'Cancelled';
  `);
  const work = require("./work")(db, catalog);
  const sessions = new Map();
  const staff = { admin: token().slice(0, 12), provider: token().slice(0, 12) };
  function api(route, data, key, res) {
    check(
      data && typeof data === "object" && !Array.isArray(data),
      "Expected a JSON object.",
    );
    const { password, service, appointment, id } = data;
    const email = String(data.email || "")
      .trim()
      .toLowerCase();
    if (route === "/login" || route === "/register") {
      check(
        typeof password === "string" &&
          password.length >= 8 &&
          password.length <= 128,
        "Use 8 to 128 characters for the password.",
      );
      let role = "customer";
      if (email === "admin" || email === "provider") {
        check(
          route === "/login" && staff[email] === password,
          "Incorrect staff login.",
        );
        role = email;
      } else {
        check(
          /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && email.length <= 150,
          "Enter a valid email.",
        );
        const user = db.prepare("SELECT * FROM users WHERE email=?").get(email);
        if (route === "/register") {
          check(!user, "Account already exists. Sign in instead.");
          const salt = token();
          db.prepare("INSERT INTO users VALUES (?,?,?)").run(
            email,
            salt,
            scryptSync(password, salt, 32),
          );
        } else
          check(
            user &&
              timingSafeEqual(user.hash, scryptSync(password, user.salt, 32)),
            "Incorrect email or password.",
          );
      }
      sessions.delete(key);
      const sid = token();
      sessions.set(sid, { email, role });
      res.setHeader(
        "Set-Cookie",
        "sid=" + sid + "; HttpOnly; SameSite=Strict; Path=/",
      );
      return {};
    }
    if (route === "/logout") {
      sessions.delete(key);
      res.setHeader(
        "Set-Cookie",
        "sid=; Max-Age=0; HttpOnly; SameSite=Strict; Path=/",
      );
      return {};
    }
    const me = sessions.get(key);
    if (route === "/work") return work(me, data);
    if (route === "/report") {
      check(
        me && typeof data.view === "string" && data.view.length > 0,
        "Select a view.",
      );
      return require("./insights").reports(
        api("/state", {}, key, res),
        db,
        data.view,
      );
    }
    if (route === "/state") {
      let jobs = [];
      if (me)
        jobs =
          me.role === "customer"
            ? db
                .prepare("SELECT * FROM jobs WHERE customer=? ORDER BY id DESC")
                .all(me.email)
            : db.prepare("SELECT * FROM jobs ORDER BY id DESC").all();
      const reviews = db
        .prepare(
          "SELECT service,rating,review FROM jobs WHERE rating IS NOT NULL ORDER BY id DESC",
        )
        .all();
      const busy = db
        .prepare(
          "SELECT service,appointment FROM jobs WHERE status!='Cancelled' AND appointment>?",
        )
        .all(indiaTime());
      const favorites =
        me?.role === "customer"
          ? db
              .prepare(
                "SELECT service FROM favorites WHERE customer=? ORDER BY service",
              )
              .all(me.email)
              .map((row) => row.service)
          : [];
      return {
        views: me ? require("./insights").reports({ me }, db) : [],
        favorites,
        catalog,
        slots,
        me,
        jobs,
        reviews,
        busy,
        now: indiaTime(),
      };
    }
    check(me, "Sign in first.");
    if (route === "/favorite") {
      check(
        me.role === "customer" &&
          Number.isInteger(service) &&
          catalog[service] &&
          typeof data.saved === "boolean",
        "Invalid favorite.",
      );
      const sql = data.saved
        ? "INSERT OR IGNORE INTO favorites VALUES (?,?)"
        : "DELETE FROM favorites WHERE customer=? AND service=?";
      db.prepare(sql).run(me.email, service);
      return {};
    }
    if (route === "/book") {
      check(
        me.role === "customer" && Number.isInteger(service) && catalog[service],
        "Choose a service as a customer.",
      );
      validateTime(appointment);
      check(typeof data.address === "string", "Enter an address.");
      const address = data.address.trim();
      check(
        address.length >= 6 && address.length <= 180,
        "Enter a full address.",
      );
      const result = db
        .prepare(
          "INSERT OR IGNORE INTO jobs(customer,service,appointment,address) VALUES (?,?,?,?)",
        )
        .run(me.email, service, appointment, address);
      check(result.changes, "Slot taken. Refresh to pick another.");
      return {};
    }
    check(Number.isInteger(id), "Invalid booking.");
    const job = db.prepare("SELECT * FROM jobs WHERE id=?").get(id);
    check(
      job && (me.role !== "customer" || job.customer === me.email),
      "Booking unavailable.",
    );
    if (route === "/history") {
      return db
        .prepare(
          "SELECT happened,status,appointment FROM history WHERE job=? ORDER BY seq",
        )
        .all(id);
    }
    if (route === "/move") {
      check(
        me.role === "customer" &&
          ["Pending", "Confirmed"].includes(job.status) &&
          job.appointment > indiaTime(),
        "Only upcoming visits can move.",
      );
      validateTime(appointment);
      check(appointment !== job.appointment, "Choose another time.");
      const result = db
        .prepare(
          "UPDATE OR IGNORE jobs SET appointment=?,status='Pending' WHERE id=? AND appointment=?",
        )
        .run(appointment, id, job.appointment);
      check(result.changes, "Slot unavailable. Refresh and retry.");
      return {};
    }
    if (route === "/review") {
      check(
        me.role === "customer" && job.status === "Completed" && !job.rating,
        "Review unavailable.",
      );
      check(
        [1, 2, 3, 4, 5].includes(data.rating) &&
          typeof data.review === "string" &&
          data.review.length <= 200,
        "Check rating and review.",
      );
      db.prepare("UPDATE jobs SET rating=?,review=? WHERE id=?").run(
        data.rating,
        data.review,
        id,
      );
    } else {
      const next = data.status;
      const allowed =
        (next === "Cancelled" &&
          ["Pending", "Confirmed"].includes(job.status)) ||
        (me.role === "provider" &&
          ((next === "Confirmed" && job.status === "Pending") ||
            (next === "Completed" && job.status === "Confirmed")));
      check(route === "/status" && allowed, "Status change unavailable.");
      db.prepare("UPDATE jobs SET status=? WHERE id=?").run(next, id);
    }
    return {};
  }
  const server = http.createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'",
    );
    const files = {
      "/desk.js": ["desk.js", "text/javascript"],
      "/month.js": ["month.js", "text/javascript"],
      "/exports.js": ["exports.js", "text/javascript"],
      "/desk.css": ["desk.css", "text/css"],
      "/": ["index.html", "text/html"],
      "/insights.js": ["insights.js", "text/javascript"],
      "/app.js": ["app.js", "text/javascript"],
      "/style.css": ["style.css", "text/css"],
    };
    if (Object.hasOwn(files, req.url)) {
      const [name, type] = files[req.url];
      res.setHeader("Content-Type", type + "; charset=utf-8");
      return res.end(readFileSync(path.join(__dirname, "public", name)));
    }
    res.setHeader("Content-Type", "application/json");
    try {
      check(
        req.method === "POST" &&
          req.headers["content-type"] === "application/json",
        "Invalid request.",
      );
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        check(body.length < 4096, "Request too large.");
      }
      const key = req.headers.cookie?.match(/(?:^|; )sid=([a-f0-9]+)/)?.[1];
      res.end(JSON.stringify(api(req.url, JSON.parse(body), key, res)));
    } catch (e) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error: e.client ? e.message : "Could not process request.",
        }),
      );
    }
  });
  server.on("close", () => db.close());
  return { server, staff };
}
module.exports = createApp;
if (require.main === module) {
  const { server, staff } = createApp();
  server.listen(3000, "127.0.0.1", () => {
    console.log("ServiceHub  http://127.0.0.1:3000");
    console.log("Demo staff logins (username / temporary password)");
    for (const [name, password] of Object.entries(staff))
      console.log(name, "/", password);
  });
}
