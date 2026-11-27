// -----------------------------------------------------------------------------
// CHARTS -- Chart.js setup and updates. The only module that touches
// `window.Chart` (loaded globally via the CDN <script> tag in index.html,
// not an ES import -- Chart.js's UMD build doesn't ship an ES module
// export, so it stays a plain global and this file just reads it).
// -----------------------------------------------------------------------------

const chartOpts = (seriesCount) => ({
  responsive: true,
  animation: false,
  scales: {
    x: { display: false },
    y: { ticks: { color: "#838fa0", font: { family: "ui-monospace, Menlo, Consolas, monospace", size: 10 } }, grid: { color: "#dde3ec" } },
  },
  plugins: { legend: { display: seriesCount > 1, labels: { color: "#4e5d6e", font: { size: 11 } } } },
});

function makeChartEntry(canvasId, series) {
  const chart = new Chart(document.getElementById(canvasId), {
    type: "line",
    data: { labels: [], datasets: series.map(s => ({ label: s.label, data: [], borderColor: s.color, borderWidth: 2, tension: 0.2, pointRadius: 0 })) },
    options: chartOpts(series.length),
  });
  return { chart, series };
}

// Each entry pairs one canvas with the series it draws -- `pick` reads one
// value out of a single telemetry_history row's `data` (the same JSON
// shape the Giga's /api/status returns).
const CHART_DEFINITIONS = [
  ["batteryVoltageChart", [{ label: "Battery Voltage (V)", color: "#2a78d6", pick: s => s.data?.power?.battery?.v }]],
  ["batteryCurrentChart", [{ label: "Battery Current (A)", color: "#eb6834", pick: s => s.data?.power?.battery?.i }]],
  ["efficiencyChart", [{ label: "Efficiency (%)", color: "#1baf7a", pick: s => s.data?.efficiencyPercent }]],
  ["dutyChart", [
    { label: "Boost Duty (%)", color: "#2a78d6", pick: s => s.data?.dutyPercent },
    { label: "Buck Duty (%)", color: "#1baf7a", pick: s => s.data?.buckDutyPercent },
  ]],
  ["loadPowerChart", [
    { label: "Load 1 (Data Center) W", color: "#2a78d6", pick: s => s.data?.power?.load1?.w },
    { label: "Load 2 (EV) W", color: "#eb6834", pick: s => s.data?.power?.load2?.w },
    { label: "Load 3 (LED Lamp) W", color: "#1baf7a", pick: s => s.data?.power?.load3?.w },
    { label: "Load 4 (Other) W", color: "#eda100", pick: s => s.data?.power?.load4?.w },
  ]],
  ["tempChart", [
    { label: "Boost GaN (C)", color: "#2a78d6", pick: s => s.data?.temps?.valid ? s.data.temps.boostC : null },
    { label: "Buck GaN (C)", color: "#1baf7a", pick: s => s.data?.temps?.valid ? s.data.temps.buckC : null },
  ]],
];

// Builds every chart. Wrapped in try/catch by the caller (main.js) so a
// Chart.js load failure can't take down the live-number polling, which has
// nothing to do with charts.
export function initCharts() {
  return CHART_DEFINITIONS.map(([canvasId, series]) => makeChartEntry(canvasId, series));
}

// `rows` is fetchHistory()'s return shape: [{ data, createdAt }, ...], oldest first.
export function updateCharts(chartEntries, rows) {
  const labels = rows.map(r => new Date(r.createdAt).toLocaleTimeString());
  chartEntries.forEach(entry => {
    entry.chart.data.labels = labels;
    entry.series.forEach((s, i) => { entry.chart.data.datasets[i].data = rows.map(s.pick); });
    entry.chart.update();
  });
}
