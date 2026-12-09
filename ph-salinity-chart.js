let phSalTabTf = "15m";
let phSalTabWindowMs = 900000;

const phSalinityChartStatus = document.getElementById("phSalinityChartStatus");
const phSalTfButtons = Array.from(document.querySelectorAll(".ph-sal-tf-btn"));

const phSalCanvas = document.getElementById("phSalinityChart");
const phSalinityChart = phSalCanvas
  ? new Chart(phSalCanvas.getContext("2d"), {
      type: "line",
      data: {
        labels: [],
        datasets: [
          {
            label: "pH Level (Target 7.5–8.5)",
            data: [],
            borderColor: "#15803d",
            backgroundColor: "rgba(21, 128, 61, 0.14)",
            borderWidth: 2.5,
            tension: 0.25,
            pointRadius: 2.5,
            yAxisID: "yPh"
          },
          {
            label: "Salinity (ppt, Target 15–25)",
            data: [],
            borderColor: "#0284c7",
            backgroundColor: "rgba(2, 132, 199, 0.14)",
            borderWidth: 2.5,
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
            bodyColor: "#e2e8f0"
          }
        },
        scales: {
          x: {
            ticks: { color: "#334155", maxTicksLimit: 6, font: { size: 11, weight: "600" } },
            grid: { color: "rgba(15, 23, 42, 0.08)" }
          },
          yPh: {
            type: "linear",
            position: "left",
            min: 0,
            max: 14,
            title: { display: true, text: "pH", color: "#15803d", font: { size: 12, weight: "700" } },
            ticks: { color: "#15803d", font: { size: 11, weight: "600" } },
            grid: { color: "rgba(15, 23, 42, 0.08)" }
          },
          ySal: {
            type: "linear",
            position: "right",
            min: 0,
            max: 40,
            title: { display: true, text: "Salinity (ppt)", color: "#0369a1", font: { size: 12, weight: "700" } },
            ticks: { color: "#0369a1", font: { size: 11, weight: "600" } },
            grid: { drawOnChartArea: false }
          }
        }
      }
    })
  : null;

function syncPhSalinityChart() {
  if (!phSalinityChart) return;

  const basePool = filterByActivePond
    ? pointsBuffer.filter((p) => (p.pond || DEFAULT_POND_NAME).toLowerCase() === activePond.toLowerCase())
    : pointsBuffer.slice();

  const cutoff = Date.now() - phSalTabWindowMs;
  const filtered = basePool.filter((p) => p.tsMs >= cutoff);
  const sample = filtered.length ? filtered : basePool.slice(-12);

  phSalinityChart.data.labels = sample.length
    ? sample.map((p) => new Date(p.tsMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))
    : ["--"];
  phSalinityChart.data.datasets[0].data = sample.map((p) => (typeof p.ph === "number" ? p.ph : null));
  phSalinityChart.data.datasets[1].data = sample.map((p) => (typeof p.salinity === "number" ? p.salinity : null));
  phSalinityChart.update();

  if (phSalinityChartStatus) {
    phSalinityChartStatus.textContent = `Window: ${phSalTabTf} • Soon to be develop (CH-03 pH & CH-04 Salinity sensors not yet connected)`;
  }
}

phSalTfButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    phSalTfButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    phSalTabTf = btn.dataset.tf;
    phSalTabWindowMs = Number(btn.dataset.ms);
    syncPhSalinityChart();
  });
});
