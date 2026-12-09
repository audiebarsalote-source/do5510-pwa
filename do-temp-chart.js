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
          borderColor: "#fbbf24",
          backgroundColor: "rgba(251, 191, 36, 0.16)",
          borderWidth: 2,
          tension: 0.25,
          pointRadius: 2.5,
          yAxisID: "yDo"
        },
        {
          label: "0.50 Threshold",
          data: [],
          borderColor: "#ef4444",
          borderDash: [5, 5],
          borderWidth: 1.5,
          pointRadius: 0,
          fill: false,
          yAxisID: "yDo"
        },
        {
          label: "Temp (°C)",
          data: [],
          borderColor: "#c084fc",
          backgroundColor: "rgba(192, 132, 252, 0.14)",
          borderWidth: 2,
          tension: 0.25,
          pointRadius: 2.5,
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
        legend: { labels: { color: "#e9d5ff", boxWidth: 12, font: { size: 11 } } },
        tooltip: {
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
          ticks: { color: "#b8b5d1", maxTicksLimit: 6, font: { size: 10 } },
          grid: { color: "rgba(167, 139, 250, 0.12)" }
        },
        yDo: {
          type: "linear",
          position: "left",
          beginAtZero: true,
          title: { display: true, text: "DO (mg/L)", color: "#fbbf24", font: { size: 11 } },
          ticks: { color: "#b8b5d1", font: { size: 10 } },
          grid: { color: "rgba(167, 139, 250, 0.12)" }
        },
        yTemp: {
          type: "linear",
          position: "right",
          display: true,
          title: { display: true, text: "Temp (°C)", color: "#c084fc", font: { size: 11 } },
          ticks: { color: "#c084fc", font: { size: 10 } },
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
