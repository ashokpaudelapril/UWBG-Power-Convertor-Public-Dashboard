import { POLL_INTERVAL_MS, STALE_AFTER_S } from "./config.js?v=20261127-2";
import { fetchLatest, fetchHistory } from "./supabase-client.js?v=20261127-2";
import { renderTelemetry, renderRelays, renderStatusPill } from "./render.js?v=20261127-2";
import { initCharts, updateCharts } from "./charts.js?v=20261127-2";

const historySummary = document.getElementById("historySummary");
let charts = [];
let latest = null;
let latestHistory = null;
let recentSamples = [];
let latestPending = false;
let historyPending = false;

try {
  charts = initCharts();
} catch (error) {
  historySummary.textContent = "Charts unavailable";
  console.error("Chart setup failed:", error);
}

function historySample({ data, createdAt }) {
  return {
    ...data?.power,
    t: Date.parse(createdAt) / 1000,
    dutyPercent: data?.dutyPercent,
    buckDutyPercent: data?.buckDutyPercent,
    efficiencyPercent: data?.efficiencyPercent,
    boostTempC: data?.temps?.valid ? data.temps.boostC : null,
    buckTempC: data?.temps?.valid ? data.temps.buckC : null,
  };
}

function renderLatest() {
  const latestTime = Date.parse(latest?.updatedAt) / 1000;
  const historyTime = Date.parse(latestHistory?.createdAt) / 1000;
  // Older publishers can refresh the latest row's data without advancing its timestamp.
  const useHistory = Number.isFinite(historyTime) &&
    (!Number.isFinite(latestTime) || historyTime > latestTime);
  const sampleTime = useHistory ? historyTime : latestTime;
  const now = Date.now() / 1000;
  const age = Math.max(0, Math.round(now - sampleTime));
  const data = useHistory ? latestHistory.data : latest?.data;
  const alignedHistory = age <= STALE_AFTER_S && Math.abs(sampleTime - historyTime) <= 8;
  renderStatusPill(data, age);
  renderTelemetry(data || {}, alignedHistory ? recentSamples : []);
  renderRelays(data?.relays || {});
}

async function refreshLatest() {
  if (latestPending) return;
  latestPending = true;
  try {
    latest = await fetchLatest();
  } catch (error) {
    latest = null;
    console.error("Latest readings unavailable:", error);
  } finally {
    latestPending = false;
    renderLatest();
  }
}

async function refreshHistory() {
  if (historyPending) return;
  historyPending = true;
  try {
    const rows = await fetchHistory();
    latestHistory = rows.at(-1) ?? null;
    const samples = rows.map(historySample).filter(sample => Number.isFinite(sample.t));
    recentSamples = samples.slice(-20);
    if (charts.length) updateCharts(charts, samples);
  } catch (error) {
    recentSamples = [];
    if (charts.length) historySummary.textContent = "History unavailable";
    console.error("History unavailable:", error);
  } finally {
    historyPending = false;
    if (!latestPending || latest || latestHistory) renderLatest();
  }
}

renderTelemetry({}, []);
renderRelays();
refreshLatest();
refreshHistory();
setInterval(refreshLatest, POLL_INTERVAL_MS);
setInterval(refreshHistory, POLL_INTERVAL_MS);
