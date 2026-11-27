const BLUE = "#245bad";
const GREEN = "#148267";
const ORANGE = "#bd5e24";
const PURPLE = "#7251a1";
const chartSeries = {
  batteryVoltageChart: [["Battery voltage (V)", BLUE, sample => sample.battery?.v]],
  batteryCurrentChart: [["Battery current (A)", ORANGE, sample => sample.battery?.i]],
  efficiencyChart: [["Efficiency (%)", GREEN, sample => sample.efficiencyPercent]],
  dutyChart: [
    ["Boost (%)", BLUE, sample => sample.dutyPercent],
    ["Buck (%)", GREEN, sample => sample.buckDutyPercent],
  ],
  loadPowerChart: [
    ["Data center (W)", BLUE, sample => sample.load1?.w],
    ["EV (W)", ORANGE, sample => sample.load2?.w],
    ["LED (W)", GREEN, sample => sample.load3?.w],
    ["Other (W)", PURPLE, sample => sample.load4?.w],
  ],
  tempChart: [
    ["Boost (°C)", BLUE, sample => sample.boostTempC],
    ["Buck (°C)", GREEN, sample => sample.buckTempC],
  ],
};

const clock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const preciseClock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" });

export function initCharts() {
  const charts = [];
  for (const [id, series] of Object.entries(chartSeries)) {
    const chart = new Chart(document.getElementById(id), {
      type: "line",
      data: { datasets: series.map(([label, color], index) => ({
        label, data: [], borderColor: color, backgroundColor: color,
        borderWidth: 1.5, borderDash: [[], [5, 3], [2, 3], [8, 3, 2, 3]][index],
        pointRadius: 0, pointHoverRadius: 3,
      })) },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        parsing: false, normalized: true,
        interaction: { intersect: false, mode: "index" },
        scales: {
          x: {
            type: "linear", grid: { display: false },
            ticks: { color: "#546277", font: { size: 10 }, maxTicksLimit: 4,
              callback: value => clock.format(value * 1000) },
          },
          y: {
            grid: { color: "#e8ecf3" },
            ticks: { color: "#546277", font: { size: 10 }, maxTicksLimit: 5 },
          },
        },
        plugins: {
          legend: {
            display: series.length > 1,
            position: "bottom",
            labels: { color: "#44546c", boxWidth: 14, boxHeight: 7, padding: 10, font: { size: 10 } },
          },
          tooltip: { callbacks: { title: items => preciseClock.format(items[0].parsed.x * 1000) } },
        },
      },
    });
    charts.push({ chart, series });
  }
  return charts;
}
export function updateCharts(charts, samples) {
  if (!charts.length) return;
  const timestamps = samples.map(sample => sample.t);
  for (const { chart, series } of charts) {
    chart.options.scales.x.display = samples.length > 0;
    for (const [index, [, , read]] of series.entries()) {
      chart.data.datasets[index].data = samples.map((sample, i) => ({ x: timestamps[i], y: read(sample) ?? null }));
    }
    chart.update();
  }
  document.getElementById("historySummary").textContent = samples.length
    ? `${samples.length.toLocaleString()} ${samples.length === 1 ? "sample" : "samples"}`
    : "Waiting for samples";
}
