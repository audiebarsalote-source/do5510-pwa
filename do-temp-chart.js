let doTabTf = "5m";
let doTabWindowMs = 300000;
let doTabVisiblePoints = [];

const doTempChartStatus = document.getElementById("doTempChartStatus");
const doTfButtons = Array.from(document.querySelectorAll(".do-tf-btn"));

function createDoTempLineConfig(getSourcePoints) {
  return {
    type: "line",
    data: {
      labels: [],
      datasets: [
        {
          label: "DO (mg/L)",
          data: [],
          borderColor: "#0284c7",
          backgroundColor: "rgba(2, 132, 199, 0.16)",
          borderWidth: 2.5,
          tension: 0.25,
          pointRadius: 3,
          pointBackgroundColor: "#0284c7",
          yAxisID: "yDo"
        },
        {
          label: "0.50 Threshold",
          data: [],
          borderColor: "#dc2626",
          borderDash: [5, 5],
          borderWidth: 1.75,
          pointRadius: 0,
          fill: false,
          yAxisID: "yDo"
        },
        {
          label: "Temp (°C)",
          data: [],
          borderColor: "#15803d",
          backgroundColor: "rgba(21, 128, 61, 0.14)",
          borderWidth: 2.5,
          tension: 0.25,
          pointRadius: 3,
          pointBackgroundColor: "#15803d",
          yAxisID: "yTemp"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          labels: {
            color: "#0f172a",
            boxWidth: 14,
            padding: 14,
            font: { size: 12, weight: "700" }
          }
        },
        tooltip: {
          backgroundColor: "#0f172a",
          titleColor: "#f8fafc",
          bodyColor: "#e2e8f0",
          callbacks: {
            title: (items) => {
              if (!items || !items.length) return "";
              const pts = getSourcePoints();
              const pt = pts[items[0].dataIndex];
              if (!pt) return items[0].label;
              const tsLabel = pt.rawTs || new Date(pt.tsMs).toLocaleString();
              return pt.pond ? `${tsLabel} • ${pt.pond}` : tsLabel;
            },
            afterBody: (items) => {
              if (!items || !items.length) return [];
              const pts = getSourcePoints();
              const pt = pts[items[0].dataIndex];
              const w = pt && pt.weather;
              if (!w) return ["Weather: No historical data on this row"];
              const lines = [];
              const cond = typeof describeWeatherCode === "function" ? describeWeatherCode(w.weatherCode) : "";
              if (cond) lines.push(`Weather: ${cond}`);
              const parts1 = [];
              if (w.airTemp !== null) parts1.push(`Air: ${w.airTemp.toFixed(1)}°C`);
              if (w.rainProb !== null) parts1.push(`Rain: ${w.rainProb}%`);
              if (parts1.length) lines.push(parts1.join(" • "));
              const parts2 = [];
              if (w.precip !== null) parts2.push(`Precip: ${w.precip} mm`);
              if (w.wind !== null) parts2.push(`Wind: ${w.wind.toFixed(1)} km/h`);
              if (parts2.length) lines.push(parts2.join(" • "));
              return lines;
            }
          }
        }
      },
      scales: {
        x: {
          ticks: { color: "#334155", maxTicksLimit: 6, font: { size: 11, weight: "600" } },
          grid: { color: "rgba(15, 23, 42, 0.08)" }
        },
        yDo: {
          type: "linear",
          position: "left",
          beginAtZero: true,
          title: { display: true, text: "DO (mg/L)", color: "#0369a1", font: { size: 12, weight: "700" } },
          ticks: { color: "#0369a1", font: { size: 11, weight: "600" } },
          grid: { color: "rgba(15, 23, 42, 0.08)" }
        },
        yTemp: {
          type: "linear",
          position: "right",
          display: true,
          title: { display: true, text: "Temp (°C)", color: "#15803d", font: { size: 12, weight: "700" } },
          ticks: { color: "#15803d", font: { size: 11, weight: "600" } },
          grid: { drawOnChartArea: false }
        }
      }
    }
  };
}

const doTabCanvas = document.getElementById("doTempTabChart");
const doTempTabChart = doTabCanvas
  ? new Chart(doTabCanvas.getContext("2d"), createDoTempLineConfig(() => doTabVisiblePoints))
  : null;

function syncDoTempTabChart() {
  if (!doTempTabChart) return;

  const basePool = filterByActivePond
    ? pointsBuffer.filter((p) => (p.pond || DEFAULT_POND_NAME).toLowerCase() === activePond.toLowerCase())
    : pointsBuffer.slice();

  const cutoff = Date.now() - doTabWindowMs;
  const filtered = basePool.filter((p) => p.tsMs >= cutoff);
  doTabVisiblePoints = filtered.length ? filtered : basePool.slice(-20);

  doTempTabChart.data.labels = doTabVisiblePoints.map((p) =>
    new Date(p.tsMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );
  doTempTabChart.data.datasets[0].data = doTabVisiblePoints.map((p) => p.do);
  doTempTabChart.data.datasets[1].data = doTabVisiblePoints.map(() => DO_ALERT_THRESHOLD);
  doTempTabChart.data.datasets[2].data = doTabVisiblePoints.map((p) => p.temp);
  doTempTabChart.data.datasets[2].hidden = !showTempSeries;
  doTempTabChart.options.scales.yTemp.display = showTempSeries;
  doTempTabChart.update();

  if (doTempChartStatus) {
    doTempChartStatus.textContent = `Window: ${doTabTf} • Points shown: ${doTabVisiblePoints.length} • Pond: ${activePond}`;
  }
}

doTfButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    doTfButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    doTabTf = btn.dataset.tf;
    doTabWindowMs = Number(btn.dataset.ms);
    syncDoTempTabChart();
  });
});
