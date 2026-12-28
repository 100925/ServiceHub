"use strict";
const desk = (() => {
  const root = document.querySelector("#desk");
  let current,
    summary = [],
    detail,
    version = 0,
    request = 0,
    locked = false;
  let calendarVisible = false;
  let activeTab = "Activity",
    expanded = false;
  const filters = {
    text: "",
    type: "All visits",
    from: "",
    through: "",
    order: "Soonest",
    service: "All services",
    page: 0,
  };
  const { rupees } = visitFiles;
  function el(tag, text, style) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    if (style) item.className = style;
    return item;
  }
  function block(style, ...children) {
    const div = el("div", undefined, style);
    div.append(...children);
    return div;
  }
  function line(text) {
    return el("p", text);
  }
  function hint(text) {
    return el("p", text, "desk-note");
  }
  function row(...children) {
    return block("desk-row", ...children);
  }
  function button(label, handler, style = "secondary") {
    const b = el("button", label, style);
    b.type = "button";
    b.onclick = async () => {
      try {
        await handler();
      } catch (error) {
        notify(error.message, true);
      }
    };
    return b;
  }
  function select(options, value) {
    const input = el("select");
    for (const entry of options) {
      const [key, text] = Array.isArray(entry) ? entry : [entry, entry];
      input.add(new Option(text, key));
    }
    if (value !== undefined) input.value = value;
    return input;
  }
  function field(label, input) {
    const wrap = el("label", label);
    wrap.append(input);
    return wrap;
  }
  function input(type, value = "") {
    const node = el("input");
    node.type = type;
    node.value = value;
    return node;
  }
  function words(max, required = true, value = "") {
    const node = el("textarea");
    node.rows = 3;
    node.maxLength = max;
    node.required = required;
    node.value = value;
    return node;
  }
  function submit(label, handler, ...children) {
    const form = el("form", undefined, "desk-form");
    const send = el("button", label, "primary");
    send.type = "submit";
    form.append(...children, send);
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (locked) return;
      try {
        await handler();
      } catch (error) {
        notify(error.message, true);
      }
    };
    return form;
  }
  function notify(message, bad = false) {
    const status = root.querySelector(".desk-alert");
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("failure", bad);
  }
  function heading(title, description) {
    return block("desk-heading", el("h3", title), hint(description));
  }
  function status(text) {
    return el("span", text, "desk-pill");
  }
  function card(title, ...children) {
    return block("desk-card", el("h4", title), ...children);
  }
  function formatTime(time) {
    return time.replace("T", " ") + " IST";
  }
  function service(job) {
    return current.catalog[job.service];
  }
  function today() {
    return current.now.slice(0, 10);
  }
  function role() {
    return current.me.role;
  }
  function active(job) {
    return ["Pending", "Confirmed"].includes(job.status);
  }
  function matching() {
    const term = filters.text.toLowerCase().trim();
    return summary
      .filter((j) => {
        const item = service(j);
        const day = j.appointment.slice(0, 10);
        if (filters.from && day < filters.from) return false;
        if (filters.through && day > filters.through) return false;
        if (filters.service !== "All services" && filters.service !== item.name)
          return false;
        const haystack = [
          "#" + j.id,
          item.name,
          item.provider,
          j.status,
          j.appointment,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
        switch (filters.type) {
          case "Unread":
            return j.unread > 0;
          case "Pinned":
            return j.pinned;
          case "My tasks":
            return j.tasks > 0;
          case "Due reminders":
            return j.reminder && j.reminder <= today();
          case "Open cases":
            return j.tickets > 0;
          case "Waiting estimates":
            return active(j) && j.offers > 0;
          case "Upcoming":
            return active(j) && j.appointment > current.now;
          case "All visits":
            return true;
          default:
            return j.status === filters.type;
        }
      })
      .sort((a, b) => {
        const order = a.appointment.localeCompare(b.appointment) || a.id - b.id;
        switch (filters.order) {
          case "Latest":
            return -order;
          case "Unread first":
            return b.unread - a.unread || order;
          case "Service":
            return service(a).name.localeCompare(service(b).name) || order;
          case "Pinned first":
            return b.pinned - a.pinned || order;
          default:
            return order;
        }
      });
  }
  function renderList() {
    const list = root.querySelector(".desk-list");
    if (!list) return;
    list.replaceChildren();
    if (filters.through && filters.from > filters.through) {
      list.append(line("The end date must follow the start date."));
      return;
    }
    const matches = matching();
    if (!matches.length) {
      list.append(hint("No visits match these filters."));
      return;
    }
    const size = 6;
    const pages = Math.ceil(matches.length / size);
    filters.page = Math.min(filters.page, pages - 1);
    const first = filters.page * size;
    const shown = matches.slice(first, first + size);
    const count = el("strong", matches.length + " matching visits");
    const exports = row(
      count,
      button("Save list as CSV", () =>
        visitFiles.saveSchedule(matches, current.catalog),
      ),
    );
    const upcoming = matches.filter(
      (j) => active(j) && j.appointment > current.now,
    );
    if (upcoming.length)
      exports.append(
        button("Export upcoming calendar", () =>
          visitFiles.saveCalendar(upcoming, current.catalog),
        ),
      );
    list.append(
      exports,
      hint(
        "Exports include all matches across pages. Calendar files contain visit starts only. Addresses and messages are omitted.",
      ),
    );
    for (const j of shown) {
      const s = service(j);
      const labels = row(status(j.status));
      if (j.pinned) labels.append(status("Pinned"));
      if (j.unread) labels.append(status(j.unread + " unread"));
      if (j.tasks) labels.append(status(j.tasks + " tasks"));
      if (j.tickets) labels.append(status(j.tickets + " cases"));
      if (j.offers && active(j)) labels.append(status("Estimate waiting"));
      if (j.reminder) labels.append(status("Reminder " + j.reminder));
      const show = button("Manage #" + j.id, () => open(j.id), "primary");
      const item = block(
        "desk-entry",
        block(
          "desk-info",
          el("strong", s.name + " · " + s.provider),
          hint(formatTime(j.appointment)),
          labels,
        ),
        show,
      );
      list.append(item);
    }
    if (pages > 1) {
      const prev = button("Previous", () => {
        filters.page--;
        renderList();
      });
      const next = button("Next", () => {
        filters.page++;
        renderList();
      });
      prev.disabled = filters.page === 0;
      next.disabled = filters.page === pages - 1;
      list.append(row(prev, status(filters.page + 1 + " / " + pages), next));
    }
  }
  function filterPanel() {
    const panel = block("desk-grid");
    function add(key, label, control) {
      control.value = filters[key];
      control.oninput = () => {
        filters[key] = control.value;
        filters.page = 0;
        renderList();
      };
      panel.append(field(label, control));
    }
    add("text", "Booking, service or provider", input("search"));
    add(
      "service",
      "Service",
      select(["All services", ...current.catalog.map((s) => s.name)]),
    );
    add(
      "type",
      "Show",
      select([
        "All visits",
        "Upcoming",
        "Pinned",
        "Unread",
        "My tasks",
        "Due reminders",
        "Open cases",
        "Waiting estimates",
        "Confirmed",
        "Pending",
        "Completed",
        "Cancelled",
      ]),
    );
    add(
      "order",
      "Order",
      select(["Soonest", "Latest", "Pinned first", "Service", "Unread first"]),
    );
    add("from", "From", input("date"));
    add("through", "Through", input("date"));
    panel.append(
      button("Clear filters", () => {
        resetFilters();
        draw();
      }),
    );
    return panel;
  }
  function resetFilters() {
    Object.assign(filters, {
      text: "",
      from: "",
      through: "",
      type: "All visits",
      order: "Soonest",
      service: "All services",
      page: 0,
    });
  }
  function draw() {
    root.replaceChildren();
    const title = el("h2", "Visit workspace");
    const unread = summary.reduce((n, j) => n + j.unread, 0);
    const due = summary.filter(
      (j) => j.reminder && j.reminder <= today(),
    ).length;
    const label = el("span", unread + " unread · " + due + " reminders due");
    const toggle = button(expanded ? "Hide list" : "Find a visit", () => {
      calendarVisible = false;
      expanded = !expanded;
      draw();
    });
    toggle.setAttribute("aria-expanded", String(expanded));
    const message = el("p", "", "desk-alert");
    message.setAttribute("role", "status");
    const calendar = button(
      calendarVisible ? "Hide calendar" : "Calendar",
      () => {
        expanded = false;
        calendarVisible = !calendarVisible;
        draw();
      },
    );
    calendar.setAttribute("aria-expanded", String(calendarVisible));
    root.append(row(title, label, toggle, calendar), message);
    if (calendarVisible) {
      const host = block("desk-section");
      root.append(host);
      planner.render(host, {
        today: today(),
        catalog: current.catalog,
        jobs: summary,
        open: (id) => open(id).catch((error) => notify(error.message, true)),
      });
    }
    if (expanded) {
      root.append(filterPanel(), block("desk-list"));
      renderList();
    }
    root.append(block("desk-view"));
    if (detail) renderDetail();
  }
  function focusDetail() {
    const title = root.querySelector(".desk-view h3");
    if (title) {
      title.tabIndex = -1;
      title.focus();
    }
  }
  function renderDetail() {
    const target = root.querySelector(".desk-view");
    target.replaceChildren();
    const j = detail.job;
    const s = service(j);
    const dismiss = button("Close", () => {
      request++;
      detail = null;
      draw();
    });
    const reload = button("Refresh visit", () => open(j.id, true));
    const title = el("h3", "#" + j.id + " · " + s.name);
    const tabs = row();
    tabs.setAttribute("aria-label", "Visit sections");
    const panels = {
      Activity: activity,
      Checklist: tasks,
      Estimate: estimates,
      Support: support,
      Personal: personal,
    };
    for (const name of Object.keys(panels)) {
      const trigger = button(
        name,
        () => {
          activeTab = name;
          renderDetail();
          focusDetail();
        },
        name === activeTab ? "primary" : "secondary",
      );
      trigger.setAttribute("aria-pressed", String(name === activeTab));
      tabs.append(trigger);
    }
    target.append(
      row(title, status(j.status), reload, dismiss),
      line(formatTime(j.appointment) + " · " + s.provider),
      tabs,
      panels[activeTab](),
    );
  }
  function updateCard(entry) {
    const timestamp = new Date(entry.created.replace(" ", "T") + "Z");
    const formatted = timestamp.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });
    return card(
      entry.kind,
      line(entry.summary),
      hint(entry.author + " · " + formatted + " IST"),
    );
  }
  function activity() {
    const panel = block(
      "desk-section",
      heading(
        "Shared updates",
        "Everyone with access to this visit can read these messages. Avoid payment details or passwords.",
      ),
    );
    const topic = select(detail.categories);
    const message = words(600);
    panel.append(
      submit(
        "Share update",
        () => save("post", { topic: topic.value, message: message.value }),
        field("Topic", topic),
        field("Message", message),
      ),
    );
    const entries = detail.updates;
    if (!entries.length) {
      panel.append(hint("No updates have been posted."));
      return panel;
    }
    panel.append(
      button("Mark updates read", () =>
        save("read", { through: entries[0].id }),
      ),
    );
    const feed = block("desk-feed", ...entries.map(updateCard));
    panel.append(feed);
    if (entries.length >= 50) {
      const more = button("Older updates", async () => {
        const currentDetail = detail;
        more.disabled = true;
        try {
          const result = await api("work", {
            action: "older",
            id: detail.job.id,
            before: entries.at(-1).id,
          });
          if (detail !== currentDetail || result.viewer !== current.me.email)
            return;
          entries.push(...result.updates);
          feed.append(...result.updates.map(updateCard));
          if (result.updates.length < 50) more.remove();
        } finally {
          more.disabled = false;
        }
      });
      panel.append(more);
    }
    return panel;
  }
  function tasks() {
    const allowed = active(detail.job);
    const items = detail.tasks;
    const count = items.filter((t) => t.completed).length;
    const panel = block(
      "desk-section",
      heading(
        "Visit checklist",
        count +
          " of " +
          items.length +
          " completed. Tasks are shared with the booking team.",
      ),
    );
    if (items.length) {
      const progress = el("progress");
      progress.max = items.length;
      progress.value = count;
      progress.setAttribute("aria-label", "Tasks completed");
      panel.append(progress);
    }
    if (allowed) {
      const owner = select(
        role() === "customer" ? ["customer"] : ["provider", "customer"],
      );
      const title = input("text");
      title.required = true;
      title.maxLength = 120;
      panel.append(
        submit(
          "Add task",
          () => save("task", { label: title.value, owner: owner.value }),
          field("Assigned to", owner),
          field("Task", title),
        ),
      );
    }
    for (const task of items) {
      const actions = row(
        status(task.completed ? "Done" : "Open"),
        status(task.owner),
      );
      if (allowed && (role() === task.owner || role() === "admin")) {
        actions.append(
          button(task.completed ? "Reopen" : "Complete", () =>
            save("complete", { task: task.id }),
          ),
        );
      }
      if (
        allowed &&
        !task.completed &&
        (role() === task.creator || role() === "admin")
      ) {
        actions.append(
          button("Remove", () => {
            if (confirm("Remove this task?"))
              return save("remove", { task: task.id });
          }),
        );
      }
      panel.append(card(task.label, actions));
    }
    return panel;
  }
  function quantity(max) {
    const node = input("number", 1);
    node.min = 1;
    node.max = max;
    node.step = 1;
    node.required = true;
    return node;
  }
  function offerForm() {
    const lines = [];
    const holder = block("desk-items");
    const total = el("output");
    const note = words(200, false);
    const add = button("Another item", append);
    function recalc() {
      const value = lines.reduce(
        (sum, line) =>
          sum + Number(line.quantity.value) * Number(line.rupees.value),
        0,
      );
      total.textContent = "Additional amount " + rupees(value);
      add.disabled = lines.length >= 8;
    }
    function append() {
      if (lines.length >= 8) return;
      const label = input("text");
      label.maxLength = 80;
      label.required = true;
      const units = quantity(100);
      const amount = quantity(100000);
      units.oninput = recalc;
      amount.oninput = recalc;
      const entry = { label, quantity: units, rupees: amount };
      lines.push(entry);
      const remove = button("Remove item", () => {
        if (lines.length <= 1) return notify("One item is required.", true);
        lines.splice(lines.indexOf(entry), 1);
        fields.remove();
        recalc();
      });
      const fields = block(
        "desk-grid",
        field("Description", label),
        field("Units", units),
        field("Unit price in INR", amount),
        remove,
      );
      holder.append(fields);
      recalc();
    }
    append();
    return submit(
      "Send estimate",
      () => {
        const entries = lines.map((line) => ({
          label: line.label.value,
          quantity: Number(line.quantity.value),
          rupees: Number(line.rupees.value),
        }));
        return save("offer", { lines: entries, note: note.value });
      },
      holder,
      row(add, total),
      field("Explanation (optional)", note),
    );
  }
  function estimates() {
    const j = detail.job;
    const sum = visitFiles.breakdown(detail);
    const panel = block(
      "desk-section",
      heading(
        "Visit estimate",
        "Only accepted extras are included. No payments are processed.",
      ),
    );
    if (j.status === "Cancelled")
      panel.append(
        hint("This visit was cancelled. Amounts below are historical."),
      );
    panel.append(
      row(
        status("Base " + rupees(detail.base)),
        status("Accepted extras " + rupees(sum.extras)),
        el("strong", "Estimate " + rupees(sum.combined)),
      ),
    );
    panel.append(
      button("Download cost breakdown", () =>
        visitFiles.saveEstimate(detail, service(j)),
      ),
    );
    if (active(j) && role() === "provider" && !sum.pending.length) {
      panel.append(card("Propose extra items", offerForm()));
    }
    if (!detail.estimates.length)
      panel.append(hint("No additional items have been offered."));
    for (const estimate of detail.estimates) {
      const display =
        estimate.state === "Offered" && !active(j) ? "Expired" : estimate.state;
      const section = card("Estimate #" + estimate.id + " · " + display);
      if (estimate.note) section.append(line(estimate.note));
      for (const item of estimate.lines) {
        section.append(
          row(
            el("span", item.label),
            hint(item.quantity + " × " + rupees(item.rupees)),
            el("strong", rupees(item.quantity * item.rupees)),
          ),
        );
      }
      section.append(line("Extras " + rupees(estimate.total)));
      if (display === "Offered") {
        const choices =
          role() === "provider"
            ? [["Withdraw", "Withdrawn"]]
            : role() === "customer"
              ? [
                  ["Accept", "Accepted"],
                  ["Decline", "Declined"],
                ]
              : [];
        const actions = row();
        for (const [label, decision] of choices) {
          actions.append(
            button(label, () => {
              if (
                confirm(
                  label +
                    " additional charges of " +
                    rupees(estimate.total) +
                    "?",
                )
              )
                return save("decide", { decision, estimate: estimate.id });
            }),
          );
        }
        section.append(actions);
      }
      panel.append(section);
    }
    return panel;
  }
  function support() {
    const panel = block(
      "desk-section",
      heading(
        "Support cases",
        "Customers can raise one active case per visit. Admins can investigate and respond.",
      ),
    );
    const openCase = detail.tickets.some((ticket) => ticket.state !== "Closed");
    if (role() === "customer" && !openCase) {
      const reason = select(detail.reasons);
      const message = words(500);
      panel.append(
        submit(
          "Open case",
          () =>
            save("ticket", { reason: reason.value, message: message.value }),
          field("Issue", reason),
          field("Describe the issue", message),
        ),
      );
    }
    if (!detail.tickets.length)
      panel.append(hint("No support cases for this visit."));
    for (const ticket of detail.tickets) {
      const section = card(
        "Case #" + ticket.id + " · " + ticket.reason,
        status(ticket.state),
        line(ticket.message),
      );
      if (ticket.resolution)
        section.append(card("Last response", line(ticket.resolution)));
      const options = detail.lifecycle[ticket.state].filter((next) => {
        if (next === "Closed" || next === "Reopened")
          return role() === "customer";
        return role() === "admin";
      });
      if (options.length) {
        const next = select(options);
        const message = words(400, false);
        const label = field("Response", message);
        next.onchange = () => {
          message.required = ["Resolved", "Reopened"].includes(next.value);
          label.firstChild.textContent = message.required
            ? "Response required"
            : "Response (optional)";
        };
        next.onchange();
        section.append(
          submit(
            "Update case",
            () => {
              if (next.value === "Closed" && !confirm("Close this case?"))
                return;
              return save("transition", {
                ticket: ticket.id,
                next: next.value,
                note: message.value,
              });
            },
            field("Next status", next),
            label,
          ),
        );
      }
      panel.append(section);
    }
    return panel;
  }
  function personal() {
    const data = detail.personal;
    const pin = input("checkbox");
    pin.checked = Boolean(data.pinned);
    const reminder = input("date", data.reminder);
    const memo = words(500, false, data.memo);
    const description =
      role() === "customer"
        ? "Visible to your account only."
        : "Shared with anyone who signs into this staff account.";
    const panel = block(
      "desk-section",
      heading(
        "Account notes",
        description +
          " Reminders appear here when you refresh. No emails are sent.",
      ),
    );
    const clear = button("Clear reminder", () => {
      reminder.value = "";
    });
    panel.append(
      submit(
        "Save preferences",
        () =>
          save("personal", {
            pinned: pin.checked,
            reminder: reminder.value,
            memo: memo.value,
          }),
        field("Pin this visit", pin),
        field("Reminder date", reminder),
        clear,
        field("Memo", memo),
      ),
    );
    return panel;
  }
  async function index(epoch) {
    const response = await api("work", { action: "index" });
    if (epoch !== version || response.viewer !== current?.me?.email)
      return false;
    summary = response.list;
    return true;
  }
  async function open(id, keep = false) {
    if (locked) return;
    const ticket = ++request;
    const epoch = version;
    const response = await api("work", { action: "detail", id });
    if (
      epoch !== version ||
      ticket !== request ||
      response.viewer !== current.me.email
    )
      return;
    detail = response;
    if (!keep) activeTab = "Activity";
    calendarVisible = false;
    expanded = false;
    draw();
    focusDetail();
  }
  async function save(action, values) {
    if (!detail || locked) return;
    const epoch = version;
    const selected = detail;
    const { job, revision } = selected;
    locked = true;
    root.inert = true;
    try {
      const response = await api("work", {
        action,
        ...values,
        revision,
        status: job.status,
        time: job.appointment,
        id: job.id,
      });
      if (
        epoch !== version ||
        response.viewer !== current.me.email ||
        detail !== selected
      )
        return;
      detail = response;
      draw();
      notify("Saved.");
      try {
        if (await index(epoch)) {
          draw();
          notify("Saved.");
        }
      } catch {
        notify("Saved. Refresh to update the visit counts.", true);
      }
    } catch (error) {
      if (epoch === version) notify(error.message, true);
    } finally {
      locked = false;
      root.inert = false;
      if (epoch === version) focusDetail();
    }
  }
  async function start(state) {
    version++;
    request++;
    const epoch = version;
    if (current?.me?.email !== state.me?.email) {
      expanded = false;
      calendarVisible = false;
      resetFilters();
    }
    current = state;
    summary = [];
    detail = null;
    root.replaceChildren();
    root.hidden = !state.me;
    if (!state.me) return;
    try {
      if (await index(epoch)) draw();
    } catch {
      if (epoch === version)
        root.append(hint("Visit tools unavailable. Select Refresh to retry."));
    }
  }
  return { start, open };
})();
