let phSalinityTabTf = "5m";
let phSalinityTabWindowMs = 300000;

const phSalinityChartStatus = document.getElementById("phSalinityChartStatus");
const phSalinityTfButtons = Array.from(document.querySelectorAll(".ph-sal-tf-btn"));

const phSalinityCanvas = document.getElementById("phSalinityChart");
const phSalinityChart = phSalinityCanvas
  ? new Chart(phSalinityCanvas.getContext("2d"), {
      type: "line",
      data: {
        labels: [],
        datasets: [
          {
            label: "pH Level (Target 7.5–8.5)",
            data: [],
            borderColor: "#eab308",
            backgroundColor: "rgba(234, 179, 8, 0.16)",
            borderWidth: 2,
            tension: 0.25,
            pointRadius: 2.5,
            yAxisID: "yPh"
          },
          {
            label: "Salinity (ppt, Target 15–25)",
            data: [],
            borderColor: "#c084fc",
            backgroundColor: "rgba(192, 132, 252, 0.14)",
            borderWidth: 2,
            tension: 0.25,
            pointRadius: 2.5,
            yAxisID: "ySal"
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { labels: { color: "#e9d5ff", boxWidth: 12, font: { size: 11 } } }
        },
        scales: {
          x: {
            ticks: { color: "#b8b5d1", maxTicksLimit: 6, font: { size: 10 } },
            grid: { color: "rgba(167, 139, 250, 0.12)" }
          },
          yPh: {
            type: "linear",
            position: "left",
            min: 0,
            max: 14,
            title: { display: true, text: "pH", color: "#eab308", font: { size: 11 } },
            ticks: { color: "#eab308", font: { size: 10 } },
            grid: { color: "rgba(167, 139, 250, 0.12)" }
          },
          ySal: {
            type: "linear",
            position: "right",
            beginAtZero: true,
            title: { display: true, text: "Salinity (ppt)", color: "#c084fc", font: { size: 11 } },
            ticks: { color: "#c084fc", font: { size: 10 } },
            grid: { drawOnChartArea: false }
          }
        }
      }
    })
  : null;

function syncPhSalinityChart() {
  if (!phSalinityChart) return;

  const hasPhSalinityPoints =
    Array.isArray(pointsBuffer) &&
    pointsBuffer.some((p) => typeof p.ph === "number" || typeof p.salinity === "number");

  if (!hasPhSalinityPoints) {
    phSalinityChart.data.labels = ["--"];
    phSalinityChart.data.datasets[0].data = [null];
    phSalinityChart.data.datasets[1].data = [null];
    phSalinityChart.update();

    if (phSalinityChartStatus) {
      phSalinityChartStatus.textContent = `Window: ${phSalinityTabTf} • Soon to be develop (CH-03 pH & CH-04 Salinity sensors not yet connected)`;
    }
    return;
  }

  const basePool = filterByActivePond
    ? pointsBuffer.filter((p) => (p.pond || DEFAULT_POND_NAME).toLowerCase() === activePond.toLowerCase())
    : pointsBuffer.slice();

  const cutoff = Date.now() - phSalinityTabWindowMs;
  const filtered = basePool.filter((p) => p.tsMs >= cutoff);
  const pts = filtered.length ? filtered : basePool.slice(-20);

  phSalinityChart.data.labels = pts.map((p) =>
    new Date(p.tsMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );
  phSalinityChart.data.datasets[0].data = pts.map((p) => (typeof p.ph === "number" ? p.ph : null));
  phSalinityChart.data.datasets[1].data = pts.map((p) => (typeof p.salinity === "number" ? p.salinity : null));
  phSalinityChart.update();

  if (phSalinityChartStatus) {
    phSalinityChartStatus.textContent = `Window: ${phSalinityTabTf} • Points shown: ${pts.length} • Pond: ${activePond}`;
  }
}

phSalinityTfButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    phSalinityTfButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    phSalinityTabTf = btn.dataset.tf;
    phSalinityTabWindowMs = Number(btn.dataset.ms);
    syncPhSalinityChart();
  });
});
