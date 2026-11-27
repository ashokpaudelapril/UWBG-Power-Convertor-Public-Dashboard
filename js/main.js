// -----------------------------------------------------------------------------
// MAIN -- the entry point. Wires supabase-client.js's fetches to
// render.js's/charts.js's rendering, on two independent timers, and
// nothing else -- no Supabase-URL knowledge, no DOM markup knowledge
// beyond what it hands to render.js, by design.
// -----------------------------------------------------------------------------
import { POLL_INTERVAL_MS } from "./config.js";
import { fetchLatest, fetchHistory } from "./supabase-client.js";
import { renderOverview, renderPower, renderStats, renderRelays, renderStatusPill } from "./render.js";
import { initCharts, updateCharts } from "./charts.js";

let CHARTS = [];
try {
  CHARTS = initCharts();
} catch (e) {
  console.error("Chart.js setup failed -- charts disabled, live numbers still work:", e);
}

async function refreshLatest() {
  try {
    const latest = await fetchLatest();
    if (!latest) {
      renderOverview(null);
      renderStatusPill(null, 0);
      return;
    }
    const ageSeconds = Math.max(0, Math.round((Date.now() - new Date(latest.updatedAt).getTime()) / 1000));
    renderStatusPill(latest.data, ageSeconds);
    renderOverview(latest.data);
    renderPower(latest.data.power || {});
    renderStats(latest.data);
    renderRelays(latest.data.relays || {});
  } catch (e) {
    console.error("refreshLatest failed:", e);
    renderOverview(null);
    renderStatusPill(null, 0);
  }
}

async function refreshHistory() {
  try {
    const rows = await fetchHistory();
    updateCharts(CHARTS, rows);
  } catch (e) {
    console.error("refreshHistory failed:", e);
  }
}

refreshLatest();
refreshHistory();
setInterval(refreshLatest, POLL_INTERVAL_MS);
setInterval(refreshHistory, POLL_INTERVAL_MS);
