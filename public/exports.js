"use strict";
const visitFiles = (() => {
  const money = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
  const rupees = (value) => money.format(value);
  function escapeCalendar(text) {
    return String(text)
      .replaceAll("\\", "\\\\")
      .replaceAll(",", "\\,")
      .replaceAll(";", "\\;")
      .replace(/\r\n|\r|\n/g, "\\n");
  }
  function fold(line) {
    const bytes = new TextEncoder();
    let result = "",
      length = 0;
    for (const char of line) {
      const size = bytes.encode(char).length;
      if (length + size > 75) {
        result += "\r\n ";
        length = 1;
      }
      result += char;
      length += size;
    }
    return result;
  }
  function utc(date) {
    return date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  }
  function calendar(jobs, catalog, stamp = new Date()) {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ServiceHub//Appointments//EN",
      "CALSCALE:GREGORIAN",
    ];
    for (const job of jobs) {
      if (!["Pending", "Confirmed"].includes(job.status)) continue;
      const item = catalog[job.service];
      const start = new Date(job.appointment + ":00+05:30");
      if (!item || !Number.isFinite(start.getTime()))
        throw Error("Check appointment details.");
      lines.push(
        "BEGIN:VEVENT",
        "UID:servicehub-" + job.id + "@localhost",
        "DTSTAMP:" + utc(stamp),
        "DTSTART:" + utc(start),
        "SUMMARY:" + escapeCalendar(item.name + " with " + item.provider),
        "DESCRIPTION:" +
          escapeCalendar("Visit #" + job.id + " · " + job.status),
        "CLASS:PRIVATE",
        "STATUS:" + (job.status === "Confirmed" ? "CONFIRMED" : "TENTATIVE"),
        "END:VEVENT",
      );
    }
    lines.push("END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
  }
  function cell(value) {
    let text = String(value ?? "");
    if (typeof value === "string" && /^[\s\u0000-\u001f]*[=+@-]/u.test(text))
      text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  function csv(rows) {
    return (
      "\ufeff" +
      rows.map((row) => row.map(cell).join(",")).join("\r\n") +
      "\r\n"
    );
  }
  function download(name, content, type) {
    const file = new Blob([content], { type });
    const link = document.createElement("a");
    const url = URL.createObjectURL(file);
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }
  function schedule(jobs, catalog) {
    const header = [
      "Booking",
      "Date (IST)",
      "Time",
      "Service",
      "Provider",
      "Status",
      "Base fee (INR)",
    ];
    const rows = jobs.map((j) => {
      const item = catalog[j.service];
      return [
        j.id,
        j.appointment.slice(0, 10),
        j.appointment.slice(11),
        item.name,
        item.provider,
        j.status,
        item.price,
      ];
    });
    return csv([header, ...rows]);
  }
  function breakdown(detail) {
    const accepted = detail.estimates.filter((e) => e.state === "Accepted");
    const pending = detail.estimates.filter((e) => e.state === "Offered");
    const sum = (entries) => entries.reduce((amount, e) => amount + e.total, 0);
    return {
      accepted,
      pending,
      extras: sum(accepted),
      proposed: sum(pending),
      combined: detail.base + sum(accepted),
    };
  }
  function costSheet(detail, item) {
    const { accepted, combined } = breakdown(detail);
    const rows = [
      ["Booking", detail.job.id],
      ["Status", detail.job.status],
      ["Appointment (IST)", detail.job.appointment],
      ["Service", item.name],
      ["Estimate only", "No payment information"],
      [],
      ["Reference", "Item", "Units", "Unit INR", "Line INR"],
      ["Base", item.name, 1, detail.base, detail.base],
    ];
    for (const estimate of accepted) {
      for (const line of estimate.lines) {
        rows.push([
          estimate.id,
          line.label,
          line.quantity,
          line.rupees,
          line.quantity * line.rupees,
        ]);
      }
    }
    rows.push(["", "Estimated total", "", "", combined]);
    return csv(rows);
  }
  function saveSchedule(jobs, catalog) {
    download(
      "servicehub-visits.csv",
      schedule(jobs, catalog),
      "text/csv;charset=utf-8",
    );
  }
  function saveCalendar(jobs, catalog) {
    download(
      "servicehub.ics",
      calendar(jobs, catalog),
      "text/calendar;charset=utf-8",
    );
  }
  function saveEstimate(detail, item) {
    download(
      "estimate-" + detail.job.id + ".csv",
      costSheet(detail, item),
      "text/csv;charset=utf-8",
    );
  }
  return {
    calendar,
    csv,
    saveSchedule,
    saveCalendar,
    saveEstimate,
    breakdown,
    rupees,
    schedule,
    costSheet,
  };
})();
if (typeof module !== "undefined") module.exports = visitFiles;
