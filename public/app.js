const $ = (s) => document.querySelector(s);
const modal = $("dialog");
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
let state;
const icons = [
  "M10 3L8 9 2 11 8 13 10 20 12 13 18 11 12 9Z M19 2v6m-3-3h6M19 16v6m-3-3h6",
  "M12 2Q4 12 4 15a8 8 0 0 0 16 0Q20 12 12 2ZM8 15q0 3 3 4",
  "M14 2L4 14H11L10 22 20 9H13Z",
  "M2 4h20v10H2ZM5 10h14M7 17l-2 4m7-4v5m5-5 2 4",
  "M4 6L9 2H16L21 7 18 10 14 7 6 22 2 19 11 6Z",
  "M4 2H20V22H4ZM4 7H20M7 4.5h2M12 10a4.5 4.5 0 1 0 .01 0",
];
async function api(route, data = {}) {
  const res = await fetch("/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const value = await res.json();
  if (!res.ok) throw Error(value.error);
  return value;
}
function show(html) {
  $("#error").textContent = "";
  $("#panel").innerHTML = html;
  if (!modal.open) modal.showModal();
}
function auth(register = false) {
  show(`<h2>${register ? "Create account" : "Sign in"}</h2>
  <form id="auth"><label>${register ? "Email" : "Email or staff username"}<input name="email" type="${register ? "email" : "text"}" required></label>
  <label>Password<input type="password" name="password" minlength="8" required></label>
  <button>${register ? "Register" : "Sign in"}</button></form>
  <p><button class="light" id="switch">${register ? "Already registered? Sign in" : "Create customer account"}</button></p>`);
  $("#switch").onclick = () => auth(!register);
  $("#auth").onsubmit = (e) => {
    e.preventDefault();
    save(
      register ? "register" : "login",
      Object.fromEntries(new FormData(e.target)),
    );
  };
}
async function save(route, data) {
  try {
    await api(route, data);
    modal.close();
    await refresh();
    window.scrollTo(0, 0);
  } catch (e) {
    if (modal.open) $("#error").textContent = e.message;
    else alert(e.message);
  }
}
function cards() {
  const term = $("#search").value.toLowerCase().trim();
  $("#cards").innerHTML =
    state.catalog
      .slice()
      .sort(
        (a, b) =>
          Number(state.favorites.includes(b.id)) -
          Number(state.favorites.includes(a.id)),
      )
      .filter((s) =>
        (s.name + " " + s.detail + " " + s.provider)
          .toLowerCase()
          .includes(term),
      )
      .map((s) => {
        const ratings = state.reviews.filter((r) => r.service === s.id);
        const score = ratings.length
          ? "★ " +
            (
              ratings.reduce((a, r) => a + r.rating, 0) / ratings.length
            ).toFixed(1)
          : "New";
        return `<article><div class="row"><svg viewBox="0 0 24 24"><path d="${icons[s.id]}"/></svg><em>${score}</em></div>
    <h3>${s.name}</h3>
    ${state.me?.role === "customer" ? `<button class="light" data-favorite="${s.id}" aria-pressed="${state.favorites.includes(s.id)}">${state.favorites.includes(s.id) ? "Remove favorite" : "Save favorite"}</button>` : ""}<p>${s.detail}<br>With ${s.provider}</p>
    <div class="row"><b>₹${s.price}</b><button data-book="${s.id}">Book now</button></div></article>`;
      })
      .join("") || "<p>No matches. Try another service.</p>";
}
function book(service, existing, previous) {
  if (!state.me) return auth();
  const s = state.catalog[service];
  const today = state.now.slice(0, 10);
  show(`<h2>${s.name}</h2><p>${s.provider} · ₹${s.price} · Pay after service</p>
    <form id="booking">
    <label>Date<input type="date" id="date" min="${today}" value="${today}" required></label>
    <label>Time (IST)<select id="slot" required></select></label>
    <label ${existing ? "hidden" : ""}>Service address<input id="address" value="${esc(existing?.address || previous?.address || "")}" minlength="6" maxlength="180" required></label>
    <button>${existing ? "Move and request confirmation" : "Confirm booking"}</button></form>
    ${state.reviews
      .filter((r) => r.service === service)
      .slice(0, 3)
      .map((r) => `<p>★ ${r.rating} &nbsp; ${esc(r.review)}</p>`)
      .join("")}`);
  function update() {
    const available = state.slots.filter((t) => {
      const a = $("#date").value + "T" + t;
      return (
        a > state.now &&
        !state.busy.some((j) => j.service === service && j.appointment === a)
      );
    });
    $("#slot").innerHTML =
      available.map((t) => `<option>${t}</option>`).join("") ||
      '<option value="">Choose another date</option>';
  }
  $("#date").onchange = update;
  update();
  $("#booking").onsubmit = (e) => {
    e.preventDefault();
    if (existing)
      return save("move", {
        id: existing.id,
        appointment: $("#date").value + "T" + $("#slot").value,
      });
    save("book", {
      service,
      appointment: $("#date").value + "T" + $("#slot").value,
      address: $("#address").value,
    });
  };
}
function review(id) {
  show(`<h2>Rate your visit</h2><form id="feedback"><label>Stars<select id="rating">${[5, 4, 3, 2, 1].map((n) => `<option>${n}</option>`).join("")}</select></label>
    <label>Public comment<input id="comment" maxlength="200"></label><button>Submit review</button></form>`);
  $("#feedback").onsubmit = (e) => {
    e.preventDefault();
    save("review", {
      id,
      rating: Number($("#rating").value),
      review: $("#comment").value,
    });
  };
}
async function refresh() {
  state = await api("state");
  showReports(state.views);
  desk.start(state);
  const { me, jobs, catalog } = state;
  const role = me?.role;
  $("#account").innerHTML = me
    ? `<span>${esc(me.email)}</span><button id="reload" class="light">Refresh</button><button id="logout">Sign out</button>`
    : '<button id="login">Sign in</button>';
  $("#shop").hidden = !!me && role !== "customer";
  cards();
  const value = jobs
    .filter((j) => j.status === "Completed")
    .reduce((sum, j) => sum + catalog[j.service].price, 0);
  $("#dashboard").innerHTML = !me
    ? ""
    : `<h2>${role === "customer" ? "My bookings" : role === "provider" ? "Provider queue" : "Admin dashboard"}</h2>
  ${
    role === "admin"
      ? `<details><summary>Service breakdown</summary>
    <table><thead><tr><th>Service</th><th>Active</th><th>Done</th><th>Value</th></tr></thead><tbody>
    ${catalog
      .map((service) => {
        const group = jobs.filter((job) => job.service === service.id);
        const active = group.filter((job) =>
          ["Pending", "Confirmed"].includes(job.status),
        ).length;
        const done = group.filter((job) => job.status === "Completed").length;
        return `<tr><th scope="row">${esc(service.name)}</th><td>${active}</td><td>${done}</td><td>₹${done * service.price}</td></tr>`;
      })
      .join("")}</tbody></table></details>`
      : ""
  }
  ${role === "admin" ? `<p>${jobs.length} bookings · Completed service value ₹${value}</p>` : ""}
  ${jobs.length ? '<label>Filter visits<select id="visitFilter"><option>All</option><option>Pending</option><option>Confirmed</option><option>Completed</option><option>Cancelled</option></select></label><p id="visibleCount" role="status"></p>' : ""}
  ${jobs.length ? "" : "<p>No bookings yet.</p>"}` +
      jobs
        .map((j) => {
          const s = catalog[j.service];
          const action = (status, label) =>
            `<button data-id="${j.id}" data-status="${status}">${label}</button>`;
          return `<article data-visit="${j.status}"><div class="row"><b>#${j.id} · ${s.name} · ₹${s.price}</b><em>${j.status}</em></div>
    <p>${j.appointment.replace("T", " ")} IST · ${s.provider} · ${esc(j.address)}<br>${esc(j.customer)}</p>
    <div class="row">
    ${role === "customer" && ["Cancelled", "Completed"].includes(j.status) ? action("repeat", "Book again") : ""}
    ${action("workspace", "Manage visit")}
    ${action("history", "Visit history")}
    ${role === "customer" && j.appointment > state.now && ["Pending", "Confirmed"].includes(j.status) ? action("move", "Reschedule") : ""}
    ${role === "provider" && j.status === "Pending" ? action("Confirmed", "Accept") : ""}
    ${role === "provider" && j.status === "Confirmed" ? action("Completed", "Complete") : ""}
    ${["Pending", "Confirmed"].includes(j.status) ? action("Cancelled", "Cancel") : ""}
    ${j.rating ? "★ " + j.rating + " " + esc(j.review) : j.status === "Completed" && role === "customer" ? action("review", "Rate service") : ""}
    </div></article>`;
        })
        .join("");
  const filter = $("#visitFilter");
  if (filter)
    filter.onchange = () => {
      let count = 0;
      for (const item of document.querySelectorAll("[data-visit]")) {
        item.hidden =
          filter.value !== "All" && item.dataset.visit !== filter.value;
        if (!item.hidden) count++;
      }
      $("#visibleCount").textContent = count + " of " + jobs.length + " visits";
    };
}
$("#search").oninput = cards;
document.onclick = (e) => {
  const { id, dataset: d } = e.target;
  if (id === "login") auth();
  if (id === "logout") save("logout");
  if (id === "close") modal.close();
  if (id === "reload") refresh();
  if (d.favorite !== undefined) {
    const service = Number(d.favorite);
    return save("favorite", {
      service,
      saved: !state.favorites.includes(service),
    });
  }
  if (d.book !== undefined) book(Number(d.book));
  if (d.status === "repeat") {
    const job = state.jobs.find((item) => item.id === Number(d.id));
    return book(job.service, null, job);
  }
  if (d.status === "workspace")
    return desk.open(Number(d.id)).catch((error) => alert(error.message));
  if (d.status === "history") {
    const viewer = state.me.email;
    return api("history", { id: Number(d.id) })
      .then((rows) => {
        if (state.me?.email !== viewer) return;
        show(
          "<h2>Visit history (IST)</h2>" +
            (rows
              .map(
                (row) =>
                  `<p>${esc(row.happened)} · ${esc(row.status)}<br>Visit: ${esc(row.appointment.replace("T", " "))}</p>`,
              )
              .join("") ||
              "<p>No changes recorded since the history upgrade.</p>"),
        );
      })
      .catch((error) => alert(error.message));
  }
  if (d.status === "move") {
    const job = state.jobs.find((j) => j.id === Number(d.id));
    return book(job.service, job);
  }
  if (d.status === "review") review(Number(d.id));
  else if (
    d.status &&
    (d.status !== "Cancelled" || confirm("Cancel this booking?"))
  )
    save("status", { id: Number(d.id), status: d.status });
};
refresh().catch((e) => alert(e.message));
