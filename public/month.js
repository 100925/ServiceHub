"use strict";
const planner = (() => {
  const months = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const dates = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  function stamp(day) {
    return new Date(day + "T00:00:00Z");
  }
  function iso(date) {
    return date.toISOString().slice(0, 10);
  }
  function jump(day, days) {
    const date = stamp(day);
    date.setUTCDate(date.getUTCDate() + days);
    return iso(date);
  }
  function first(day) {
    return day.slice(0, 7) + "-01";
  }
  function offset(day, amount) {
    const date = stamp(first(day));
    date.setUTCMonth(date.getUTCMonth() + amount);
    if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) return day;
    const last = new Date(date);
    last.setUTCMonth(last.getUTCMonth() + 1);
    last.setUTCDate(0);
    date.setUTCDate(Math.min(Number(day.slice(8)), last.getUTCDate()));
    return iso(date);
  }
  function weeks(day) {
    const start = first(day);
    const dow = (stamp(start).getUTCDay() + 6) % 7;
    const end = stamp(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    end.setUTCDate(0);
    const size = Math.ceil((end.getUTCDate() + dow) / 7) * 7;
    return Array.from({ length: size }, (_, i) => {
      const date = stamp(start);
      date.setUTCDate(date.getUTCDate() + i - dow);
      if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999)
        return null;
      return iso(date);
    });
  }
  function byDay(jobs) {
    const result = new Map();
    for (const j of jobs) {
      const date = j.appointment.slice(0, 10);
      if (!result.has(date)) result.set(date, []);
      result.get(date).push(j);
    }
    for (const group of result.values()) {
      group.sort(
        (a, b) => a.appointment.localeCompare(b.appointment) || a.id - b.id,
      );
    }
    return result;
  }
  function render(host, options) {
    const { today, catalog, jobs, open } = options;
    let chosen = options.chosen || today;
    let mode = "Active";
    function node(tag, text, style) {
      const element = document.createElement(tag);
      if (style) element.className = style;
      if (text !== undefined) element.textContent = text;
      return element;
    }
    function button(label, handler) {
      const b = node("button", label, "secondary");
      b.type = "button";
      b.onclick = handler;
      return b;
    }
    const toolbar = node("div", undefined, "month-heading");
    const heading = node("h3");
    heading.setAttribute("aria-live", "polite");
    const picker = node("input");
    picker.type = "date";
    picker.min = "0001-01-01";
    picker.max = "9999-12-31";
    picker.setAttribute("aria-label", "Jump to date");
    picker.onchange = () => {
      if (picker.value && picker.validity.valid) choose(picker.value, false);
    };
    const filter = node("select");
    filter.setAttribute("aria-label", "Visit status in calendar");
    for (const name of [
      "Active",
      "All",
      "Pending",
      "Confirmed",
      "Completed",
      "Cancelled",
    ]) {
      filter.add(new Option(name, name));
    }
    filter.onchange = () => {
      mode = filter.value;
      repaint(false);
    };
    const previous = button("Previous month", () =>
      choose(offset(chosen, -1), false),
    );
    const next = button("Next month", () => choose(offset(chosen, 1), false));
    const reset = button("Today", () => choose(today, false));
    toolbar.append(heading, previous, reset, next);
    const optionsRow = node("div", undefined, "desk-grid");
    optionsRow.append(picker, filter);
    const instructions = node(
      "p",
      "Counts show matching visits. Select a date or move with the arrow keys. Times are in IST.",
      "desk-note",
    );
    const grid = node("div", undefined, "month-grid");
    const details = node("div", undefined, "month-detail");
    details.setAttribute("aria-live", "polite");
    host.append(toolbar, optionsRow, instructions, grid, details);
    function choose(day, focus) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith("0000")) return;
      chosen = day;
      repaint(focus);
    }
    function matches(job) {
      if (mode === "All") return true;
      if (mode === "Active")
        return job.status === "Pending" || job.status === "Confirmed";
      return job.status === mode;
    }
    function navigate(e) {
      const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      if (Object.hasOwn(moves, e.key)) {
        e.preventDefault();
        choose(jump(chosen, moves[e.key]), true);
      } else if (e.key === "PageUp" || e.key === "PageDown") {
        e.preventDefault();
        choose(offset(chosen, e.key === "PageUp" ? -1 : 1), true);
      } else if (e.key === "Home") {
        e.preventDefault();
        choose(first(chosen), true);
      }
    }
    function dayTile(date, index, count) {
      if (!date) return node("span");
      const tile = button(String(Number(date.slice(8))), () =>
        choose(date, true),
      );
      tile.className = index % 7 >= 5 ? "weekend" : "";
      if (!date.startsWith(chosen.slice(0, 7))) tile.classList.add("outside");
      if (date === today) tile.setAttribute("aria-current", "date");
      tile.tabIndex = chosen === date ? 0 : -1;
      tile.setAttribute("aria-pressed", String(date === chosen));
      tile.setAttribute(
        "aria-label",
        dates.format(stamp(date)) + ", " + count + " visits",
      );
      if (count) tile.append(node("span", String(count), "day-count"));
      tile.onkeydown = navigate;
      return tile;
    }
    function visitRow(job) {
      const row = node("div", undefined, "desk-row");
      const item = catalog[job.service];
      const title = node(
        "strong",
        job.appointment.slice(11) + " · " + item.name,
      );
      const status = node("span", job.status, "desk-pill");
      const manage = button("Manage #" + job.id, () => open(job.id));
      row.append(title, status, manage);
      return row;
    }
    function repaint(focus) {
      const groups = byDay(jobs.filter(matches));
      const selected = groups.get(chosen) || [];
      heading.textContent = months.format(stamp(chosen));
      picker.value = chosen;
      previous.disabled = offset(chosen, -1) === chosen;
      next.disabled = offset(chosen, 1) === chosen;
      grid.replaceChildren();
      for (const name of ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]) {
        grid.append(node("span", name, "weekday"));
      }
      const days = weeks(chosen);
      days.forEach((date, i) =>
        grid.append(dayTile(date, i, groups.get(date)?.length || 0)),
      );
      details.replaceChildren(node("strong", dates.format(stamp(chosen))));
      if (!selected.length) {
        details.append(node("p", "No matching visits.", "desk-note"));
      } else {
        for (const job of selected) details.append(visitRow(job));
      }
      if (focus) grid.querySelector('[aria-pressed="true"]')?.focus();
    }
    repaint(false);
  }
  return { render, weeks, offset, byDay };
})();
if (typeof module !== "undefined") module.exports = planner;
