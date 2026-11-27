import { POWER_LABELS, RELAY_LABELS, STALE_AFTER_S } from "./config.js?v=20261127-2";

const SOURCE_METERS = Object.entries(POWER_LABELS).slice(0, 4);
const LOAD_METERS = Object.entries(POWER_LABELS).slice(4);

const PERFORMANCE_METERS = [
  ["Boost duty cycle", "%", data => data.dutyPercent, "dutyPercent", "duty"],
  ["Buck duty cycle", "%", data => data.buckDutyPercent, "buckDutyPercent", "duty"],
  ["Efficiency", "%", data => data.efficiencyPercent, "efficiencyPercent", "efficiency"],
  ["Boost GaN temperature", "°C", data => data.temps?.valid ? data.temps.boostC : null, "boostTempC", "temperature"],
  ["Buck GaN temperature", "°C", data => data.temps?.valid ? data.temps.buckC : null, "buckTempC", "temperature"],
];
const POWER_MEASUREMENT = { V: "voltage", A: "current", W: "power" };
const TREND_WINDOW_SECONDS = 5;
const STEADY_SECONDS = 3;
const MAX_SAMPLE_GAP_SECONDS = 8;
const TREND_BUFFERS = { V: 0.20, A: 0.05, W: 0.25, "%": 1, "°C": 0.5 };
const TREND_LABELS = { rising: "↑ Rising", falling: "↓ Falling", steady: "— Steady", settling: "Settling" };
let trendSamples = [];

function trendAt(samples, index, read, buffer) {
  const current = samples[index];
  const after = read(current);
  if (!Number.isFinite(after)) return "";
  const target = current.t - TREND_WINDOW_SECONDS;
  for (let i = index - 1; i >= 0; i--) {
    if (samples[i + 1].t - samples[i].t > MAX_SAMPLE_GAP_SECONDS) return "";
    const before = read(samples[i]);
    if (!Number.isFinite(before)) return "";
    if (samples[i].t > target + 1.5) continue;
    if (samples[i].t < target - 1.5) return "";
    const change = after - before;
    if (Math.abs(change) <= buffer + 1e-9) return "steady";
    return change > 0 ? "rising" : "falling";
  }
  return "";
}

function getTrend(samples, read, buffer) {
  const last = samples.length - 1;
  if (last < 1) return "";
  const current = trendAt(samples, last, read, buffer);
  if (current !== "steady") return current;

  for (let i = last - 1; i >= 0; i--) {
    if (trendAt(samples, i, read, buffer) !== "steady") return "settling";
    if (samples[last].t - samples[i].t >= STEADY_SECONDS) return "steady";
  }
  return "settling";
}

function format(value, unit, digits = 2) {
  return Number.isFinite(value) ? `${value.toFixed(digits)} ${unit}` : "—";
}

function readingTrend(value, unit, read) {
  if (!Number.isFinite(value)) return "";
  return getTrend(trendSamples, read, TREND_BUFFERS[unit]);
}

function trendLabel(trend) {
  return trend ? `<span class="trend trend-${trend}">${TREND_LABELS[trend]}</span>` : "";
}

function meter(label, value, unit, digits, read, measurement, details = "") {
  const hasValue = Number.isFinite(value);
  const trend = readingTrend(value, unit, read);
  return `<article class="meter"${trend ? ` data-trend="${trend}"` : ""}>
    <h3>${label}</h3>
    <span class="meter-value" data-measurement="${measurement}">${hasValue ? value.toFixed(digits) : "—"} <small>${hasValue ? unit : ""}</small></span>
    <div class="meter-trend">${trendLabel(trend)}</div>
    ${details}
  </article>`;
}

function powerDetail(key, reading, field, unit, label) {
  const trend = readingTrend(reading[field], unit, sample => sample[key]?.[field]);
  return `<span class="meter-detail-value">
    <span data-measurement="${POWER_MEASUREMENT[unit]}" aria-label="${label}: ${format(reading[field], unit)}">${format(reading[field], unit)}</span>
    ${trendLabel(trend)}
  </span>`;
}

function renderPowerGrid(id, meters, power) {
  document.getElementById(id).innerHTML = meters.map(([key, label]) => {
    const reading = power[key] || {};
    return meter(label, reading.v, "V", 2, sample => sample[key]?.v, POWER_MEASUREMENT.V,
      `<div class="meter-detail">
        ${powerDetail(key, reading, "i", "A", "Current")}
        ${powerDetail(key, reading, "w", "W", "Power")}
      </div>`);
  }).join("");
}

export function renderTelemetry(data, recentSamples) {
  trendSamples = recentSamples;
  const power = data.power || {};
  renderPowerGrid("sourceGrid", SOURCE_METERS, power);
  renderPowerGrid("loadGrid", LOAD_METERS, power);
  const total = power.load || {};
  document.getElementById("loadTotal").innerHTML = `
    <span>Total load</span>${powerDetail("load", total, "v", "V", "Voltage")}
    ${powerDetail("load", total, "i", "A", "Current")}${powerDetail("load", total, "w", "W", "Power")}`;
  document.getElementById("statsGrid").innerHTML = PERFORMANCE_METERS
    .map(([label, unit, read, key, measurement]) =>
      meter(label, read(data), unit, 1, sample => sample[key], measurement)).join("");
}

export function renderRelays(relays = {}) {
  document.getElementById("relayGrid").innerHTML = Object.entries(RELAY_LABELS).map(([key, label]) => {
    const relay = relays[key];
    const waiting = relay && relay.desired !== relay.actual;
    const stateClass = waiting ? " wait" : relay?.actual ? " on" : "";
    const state = !relay ? "Unavailable" : waiting
      ? (relay.actual ? "On · Off requested" : "Off · On requested")
      : relay.actual ? "On" : "Off";
    return `<article class="relay-row"><div><h3 class="relay-name">${label}</h3>
      <span class="relay-state${stateClass}">${state}</span></div></article>`;
  }).join("");
}

export function renderStatusPill(data, ageSeconds) {
  const pill = document.getElementById("statusPill");
  const banner = document.getElementById("faultBanner");
  const ageLabel = document.getElementById("ageLabel");
  let style = "offline";
  let label = "No data yet";
  const stale = data && (!Number.isFinite(ageSeconds) || ageSeconds > STALE_AFTER_S);

  if (stale) {
    label = "No recent data";
  } else if (data?.faulted) {
    style = "fault";
    label = "Fault";
  } else if (data?.remoteStopped) {
    style = "stopped";
    label = "Charging stopped";
  } else if (data) {
    style = "ok";
    label = "Online";
  }

  if (pill.textContent !== label) {
    pill.textContent = label;
    pill.className = `status ${style}`;
  }
  banner.hidden = style !== "fault";
  banner.textContent = banner.hidden ? "" : `Fault: ${data.faultReason || "Unknown cause"}`;
  ageLabel.textContent = !data || !Number.isFinite(ageSeconds) ? "" : ageSeconds < 2
    ? "Updated just now" : `Updated ${ageSeconds}s ago`;
}
