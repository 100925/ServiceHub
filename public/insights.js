"use strict";
const reportTools = (() => {
  const collator = new Intl.Collator("en-IN", {
    numeric: true,
    sensitivity: "base",
  });
  const numeric = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)%?$/;
  function clean(value) {
    return String(value ?? "")
      .trim()
      .toLowerCase();
  }
  function number(value) {
    const text = clean(value);
    return numeric.test(text) ? Number(text.replace("%", "")) : null;
  }
  function compare(a, b) {
    const left = number(a);
    const right = number(b);
    if (left !== null && right !== null) return left - right;
    return collator.compare(String(a), String(b));
  }
  function matches(row, settings) {
    const term = clean(settings.term);
    if (!term) return true;
    const cells = settings.column < 0 ? row : [row[settings.column]];
    return cells.some((cell) => {
      const value = clean(cell);
      switch (settings.operator) {
        case "equals":
          return value === term;
        case "starts":
          return value.startsWith(term);
        case "min":
          return (
            number(value) !== null &&
            number(term) !== null &&
            number(value) >= number(term)
          );
        case "max":
          return (
            number(value) !== null &&
            number(term) !== null &&
            number(value) <= number(term)
          );
        default:
          return value.includes(term);
      }
    });
  }
  function transform(rows, settings) {
    const selected = rows.filter((row) => matches(row, settings));
    if (settings.sort >= 0) {
      const index = settings.sort;
      selected.sort(
        (a, b) => compare(a[index], b[index]) * (settings.desc ? -1 : 1),
      );
    }
    return selected;
  }
  function summary(rows, index) {
    const values = rows
      .map((row) => row[index])
      .filter((value) => clean(value) !== "");
    const distinct = new Set(values.map(clean)).size;
    const missing = rows.length - values.length;
    const amounts = values.map(number).filter((n) => n !== null);
    const base = { distinct, missing, count: values.length };
    if (!amounts.length || amounts.length !== values.length) return base;
    const sorted = amounts.sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2
        ? sorted[middle]
        : (sorted[middle] + sorted[middle - 1]) / 2;
    const sum = sorted.reduce((a, b) => a + b, 0);
    return {
      ...base,
      min: sorted[0],
      max: sorted.at(-1),
      median,
      average: sum / sorted.length,
    };
  }
  function frequencies(rows, index) {
    const counts = new Map();
    for (const row of rows) {
      const value = String(row[index] ?? "").trim() || "(blank)";
      counts.set(value, (counts.get(value) || 0) + 1);
    }
    return [...counts.entries()].sort(
      ([a, n], [b, m]) => m - n || compare(a, b),
    );
  }
  function page(rows, current, size) {
    const pages = Math.max(1, Math.ceil(rows.length / size));
    const index = Math.max(0, Math.min(current, pages - 1));
    return {
      items: rows.slice(index * size, index * size + size),
      index,
      pages,
    };
  }
  function projection(data, visible) {
    const cols = data.columns.map((_, i) => i).filter((i) => visible.has(i));
    return [data.columns, ...data.rows].map((row) => cols.map((i) => row[i]));
  }
  function node(tag, text, style) {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (style) e.className = style;
    return e;
  }
  function group(...children) {
    const e = node("div", undefined, "report-line");
    e.append(...children);
    return e;
  }
  function action(text, handler) {
    const button = node("button", text);
    button.type = "button";
    button.onclick = handler;
    return button;
  }
  function field(text, element) {
    const label = node("label", text);
    label.append(element);
    return label;
  }
  function select(options) {
    const control = node("select");
    for (const [key, text] of options) control.add(new Option(text, key));
    return control;
  }
  function distribution(rows, column) {
    const panel = node("div", undefined, "report-bars");
    const all = frequencies(rows, column);
    for (const [label, value] of all.slice(0, 10)) {
      const bar = node("meter");
      bar.min = 0;
      bar.max = rows.length;
      bar.value = value;
      bar.setAttribute("aria-label", label + " frequency");
      const share = ((value * 100) / rows.length).toFixed(1) + "%";
      panel.append(
        group(node("span", label), bar, node("span", value + " · " + share)),
      );
    }
    if (all.length > 10)
      panel.append(node("p", "Showing the ten most frequent values."));
    return panel;
  }
  function stats(rows, columns, index) {
    const box = node("div", undefined, "report-summary");
    if (!rows.length || index < 0) return box;
    const result = summary(rows, index);
    const title = node("h4", columns[index] + " · filtered rows");
    const metrics = group();
    const names = {
      count: "Filled",
      distinct: "Distinct",
      missing: "Blank",
      min: "Minimum",
      max: "Maximum",
      median: "Median",
      average: "Mean",
    };
    const format = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
    for (const [key, value] of Object.entries(result)) {
      metrics.append(node("span", names[key] + " " + format.format(value)));
    }
    box.append(title, metrics);
    if (result.average !== undefined)
      box.append(
        node(
          "p",
          "Percentages use percentage points. Numeric summaries include every matching row.",
        ),
      );
    box.append(distribution(rows, index));
    return box;
  }
  function saveFile(title, rows) {
    const name = title.replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
    const url = URL.createObjectURL(
      new Blob([visitFiles.csv(rows)], { type: "text/csv;charset=utf-8" }),
    );
    const anchor = node("a");
    anchor.href = url;
    anchor.download = "servicehub-" + name + ".csv";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }
  function display(host, data) {
    const columns = data.columns;
    const indexed = columns.map((name, index) => [index, name]);
    const visible = new Set(indexed.map(([index]) => index));
    const settings = {
      term: "",
      column: -1,
      operator: "contains",
      sort: -1,
      desc: false,
    };
    let current = 0;
    let matches = [];
    const column = select([[-1, "All columns"], ...indexed]);
    const operator = select([
      ["contains", "Contains"],
      ["equals", "Exact value"],
      ["starts", "Starts with"],
      ["min", "At least"],
      ["max", "At most"],
    ]);
    const search = node("input");
    search.type = "search";
    const perPage = select([
      [10, "10"],
      [25, "25"],
      [50, "50"],
      [100, "100"],
    ]);
    const summarize = select([[-1, "No summary"], ...indexed]);
    const breakdown = node("div");
    const count = node("p");
    count.setAttribute("role", "status");
    const viewport = node("div", undefined, "report-scroll");
    viewport.tabIndex = 0;
    viewport.setAttribute("aria-label", "Report results");
    viewport.setAttribute("role", "region");
    const table = node("table");
    viewport.append(table);
    const pagination = group();
    const choices = node("details");
    const chooser = group();
    choices.append(node("summary", "Visible columns"), chooser);
    const inputs = [];
    for (const [i, label] of indexed) {
      const checkbox = node("input");
      checkbox.type = "checkbox";
      checkbox.checked = true;
      checkbox.onchange = () => {
        if (checkbox.checked) visible.add(i);
        else if (visible.size === 1) {
          checkbox.checked = true;
          count.textContent = "Keep at least one column visible.";
          return;
        } else visible.delete(i);
        if (!visible.has(settings.sort)) settings.sort = -1;
        render();
      };
      chooser.append(field(label, checkbox));
      inputs.push(checkbox);
    }
    function headers() {
      const row = table.createTHead().insertRow();
      for (const [i, label] of indexed) {
        if (!visible.has(i)) continue;
        const th = node("th");
        th.scope = "col";
        const sorted = settings.sort === i;
        if (sorted)
          th.setAttribute(
            "aria-sort",
            settings.desc ? "descending" : "ascending",
          );
        const suffix = sorted ? (settings.desc ? " ↓" : " ↑") : "";
        const button = action(label + suffix, () => {
          settings.desc = settings.sort === i ? !settings.desc : false;
          settings.sort = i;
          current = 0;
          render();
          table.querySelector("[aria-sort] button")?.focus();
        });
        th.append(button);
        row.append(th);
      }
    }
    function move(n) {
      current = n;
      render();
      viewport.focus();
    }
    function navigation(slice) {
      const previous = action("Previous", () => move(current - 1));
      const next = action("Next", () => move(current + 1));
      const first = action("First", () => move(0));
      const last = action("Last", () => move(slice.pages - 1));
      first.disabled = previous.disabled = current === 0;
      last.disabled = next.disabled = current >= slice.pages - 1;
      const position = node(
        "span",
        "Page " + (current + 1) + " of " + slice.pages,
      );
      pagination.replaceChildren(first, previous, position, next, last);
    }
    function render() {
      matches = transform(data.rows, settings);
      const slice = page(matches, current, Number(perPage.value));
      current = slice.index;
      table.replaceChildren();
      table.createCaption().textContent = data.title;
      headers();
      const body = table.createTBody();
      for (const row of slice.items) {
        const tr = body.insertRow();
        row.forEach((value, index) => {
          if (visible.has(index)) tr.insertCell().textContent = value ?? "";
        });
      }
      navigation(slice);
      count.textContent = matches.length + " of " + data.rows.length + " rows";
      if (
        ["min", "max"].includes(settings.operator) &&
        settings.term &&
        number(settings.term) === null
      ) {
        count.textContent = "Enter a number or percentage for this comparison.";
      }
      download.disabled = !matches.length;
      breakdown.replaceChildren(
        stats(matches, columns, Number(summarize.value)),
      );
    }
    function sync() {
      current = 0;
      settings.term = search.value;
      settings.column = Number(column.value);
      settings.operator = operator.value;
      search.placeholder = ["min", "max"].includes(operator.value)
        ? "Number or percentage"
        : "Search values";
      render();
    }
    const reset = action("Reset view", () => {
      column.value = "-1";
      operator.value = "contains";
      search.value = "";
      perPage.value = "10";
      summarize.value = "-1";
      settings.sort = -1;
      settings.desc = false;
      inputs.forEach((input, i) => {
        input.checked = true;
        visible.add(i);
      });
      sync();
    });
    const download = action("Export filtered CSV", () => {
      if (
        confirm(
          "Download all matching rows with visible columns? Keep customer information private.",
        )
      ) {
        saveFile(data.title, projection({ columns, rows: matches }, visible));
      }
    });
    for (const control of [column, operator, perPage, summarize])
      control.onchange = sync;
    search.oninput = sync;
    host.append(
      group(
        field("Search in", column),
        field("Match", operator),
        field("Value", search),
      ),
      group(
        field("Rows per page", perPage),
        field("Summarize column", summarize),
        reset,
        download,
      ),
      choices,
      breakdown,
      count,
      viewport,
      pagination,
    );
    sync();
  }
  let revision = 0;
  function show(list) {
    const host = document.querySelector("#insights");
    const version = ++revision;
    host.replaceChildren();
    host.hidden = !list.length;
    if (!list.length) return;
    const category = select([
      ["", "All categories"],
      ...[...new Set(list.map((item) => item.section))].map((name) => [
        name,
        name,
      ]),
    ]);
    const finder = node("input");
    finder.type = "search";
    finder.placeholder = "Search reports";
    const reports = node("select");
    const result = node("div");
    const reload = action("Refresh report", load);
    let request = 0;
    function populate() {
      request++;
      result.replaceChildren();
      reports.replaceChildren(new Option("Select a view", ""));
      const groups = new Map();
      for (const item of list) {
        if (category.value && item.section !== category.value) continue;
        if (
          !clean(item.title + " " + item.section).includes(clean(finder.value))
        )
          continue;
        if (!groups.has(item.section)) {
          const section = node("optgroup");
          section.label = item.section;
          groups.set(item.section, section);
          reports.append(section);
        }
        groups.get(item.section).append(new Option(item.title, item.id));
      }
      reload.disabled = true;
      if (!groups.size)
        result.append(node("p", "No reports match your search."));
    }
    async function load() {
      const ticket = ++request;
      result.replaceChildren();
      reload.disabled = true;
      if (!reports.value) return;
      result.textContent = "Loading…";
      try {
        const data = await api("report", { view: reports.value });
        if (ticket !== request || version !== revision) return;
        result.replaceChildren(node("p", data.note));
        if (data.rows.length) display(result, data);
        else result.append(node("p", "No matching records yet."));
      } catch (error) {
        if (ticket === request) result.textContent = error.message;
      } finally {
        if (ticket === request) reload.disabled = false;
      }
    }
    finder.oninput = populate;
    category.onchange = populate;
    reports.onchange = load;
    host.append(
      node("h2", "Booking tools"),
      group(field("Category", category), field("Find a report", finder)),
      group(field("View · IST", reports), reload),
      result,
    );
    populate();
  }
  return { show, transform, summary, page, projection, frequencies };
})();
function showReports(list) {
  reportTools.show(list);
}
if (typeof module !== "undefined") module.exports = reportTools;
