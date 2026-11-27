// -----------------------------------------------------------------------------
// RENDER -- pure DOM-rendering functions. Each one takes already-fetched
// data (never touches Supabase itself) and writes to one specific element.
// -----------------------------------------------------------------------------
import { POWER_LABELS, RELAY_LABELS, STALE_AFTER_S } from "./config.js";

export function fmt(n, d = 2) {
  return (typeof n === "number") ? n.toFixed(d) : "--";
}

export function renderOverview(data) {
  const readings = [
    ["overviewLoad", data?.power?.load?.w, 2],
    ["overviewBattery", data?.power?.battery?.v, 2],
    ["overviewEfficiency", data?.efficiencyPercent, 1],
  ];
  for (const [id, reading, digits] of readings) {
    document.getElementById(id).textContent = Number.isFinite(reading) ? reading.toFixed(digits) : "—";
  }
}

export function renderPower(power) {
  const grid = document.getElementById("powerGrid");
  grid.innerHTML = "";
  for (const key of Object.keys(POWER_LABELS)) {
    const r = (power && power[key]) || {};
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="label">${POWER_LABELS[key]}</div>
      <div class="value">${fmt(r.v)} V</div>
      <div class="sub2">${fmt(r.i)} A · ${fmt(r.w)} W</div>`;
    grid.appendChild(card);
  }
}

export function renderStats(data) {
  const grid = document.getElementById("statsGrid");
  const temps = data.temps || {};
  grid.innerHTML = `
    <div class="card"><div class="label">Boost Duty Cycle</div><div class="value">${fmt(data.dutyPercent, 1)}%</div></div>
    <div class="card"><div class="label">Buck Duty Cycle</div><div class="value">${fmt(data.buckDutyPercent, 1)}%</div></div>
    <div class="card"><div class="label">Efficiency</div><div class="value">${fmt(data.efficiencyPercent, 1)}%</div></div>
    <div class="card"><div class="label">Boost GaN Temp</div><div class="value">${temps.valid ? fmt(temps.boostC, 1) + " C" : "--"}</div></div>
    <div class="card"><div class="label">Buck GaN Temp</div><div class="value">${temps.valid ? fmt(temps.buckC, 1) + " C" : "--"}</div></div>`;
}

export function renderRelays(relays) {
  const grid = document.getElementById("relayGrid");
  grid.innerHTML = "";
  for (const name of Object.keys(RELAY_LABELS)) {
    const r = (relays && relays[name]) || { desired: false, actual: false };
    let stateClass = "off", stateText = "OFF";
    if (r.desired && r.actual) { stateClass = "on"; stateText = "ON"; }
    else if (r.desired && !r.actual) { stateClass = "wait"; stateText = "WAIT"; }

    const row = document.createElement("div");
    row.className = "relay-row";
    row.innerHTML = `
      <span class="name">${RELAY_LABELS[name]}</span>
      <span class="relay-state ${stateClass}">${stateText}</span>`;
    grid.appendChild(row);
  }
}

export function renderStatusPill(data, ageSeconds) {
  const pill = document.getElementById("statusPill");
  const banner = document.getElementById("faultBanner");
  const ageLabel = document.getElementById("ageLabel");

  if (!data) {
    pill.className = "tag offline";
    pill.textContent = "No data yet";
    banner.classList.remove("show");
    ageLabel.textContent = "";
    return;
  }

  if (ageSeconds > STALE_AFTER_S) {
    pill.className = "tag offline";
    pill.textContent = "Stale (board may be offline)";
  } else if (data.faulted) {
    pill.className = "tag fault";
    pill.textContent = "Fault";
    banner.textContent = "⚠ FAULT — " + (data.faultReason || "unknown");
    banner.classList.add("show");
  } else if (data.remoteStopped) {
    pill.className = "tag stopped";
    pill.textContent = "Stopped (remote)";
  } else {
    pill.className = "tag ok";
    pill.textContent = "OK";
  }
  if (!data.faulted) banner.classList.remove("show");
  ageLabel.textContent = ageSeconds < 2 ? "updated just now" : `updated ${ageSeconds}s ago`;
}
