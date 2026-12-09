function activateTab(tabId) {
  document.querySelectorAll(".hmi-tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-pane").forEach((p) => {
    p.classList.toggle("active", p.id === tabId);
  });

  if (tabId === "tabTelemetry") {
    if (typeof syncDoTempTabChart === "function") syncDoTempTabChart();
    if (typeof doTempTabChart !== "undefined" && doTempTabChart) doTempTabChart.resize();
  } else if (tabId === "tabWaterQuality") {
    if (typeof syncPhSalinityChart === "function") syncPhSalinityChart();
    if (typeof phSalinityChart !== "undefined" && phSalinityChart) phSalinityChart.resize();
  } else if (tabId === "tabTrend") {
    if (typeof telemetryChart !== "undefined" && telemetryChart) telemetryChart.resize();
  }
}

document.querySelectorAll(".hmi-tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => activateTab(btn.dataset.tab));
});

document.querySelectorAll("[data-open-tab]").forEach((btn) => {
  btn.addEventListener("click", () => activateTab(btn.dataset.openTab));
});

document.getElementById("railEspBtn")?.addEventListener("click", () => {
  if (typeof maintenanceText !== "undefined" && maintenanceText) {
    maintenanceText.textContent = "ESP32 38-pin controller: active ang 3.3V logic rail at Wi-Fi/MQTT telemetry bridge.";
  }
});

document.getElementById("railMaxBtn")?.addEventListener("click", () => {
  if (typeof maintenanceText !== "undefined" && maintenanceText) {
    maintenanceText.textContent = "MAX3232 (HW-044) serial converter: may fault kaya naka-pause muna ang serial data mula sa Lutron DO-5510.";
  }
});

document.getElementById("railPwrBtn")?.addEventListener("click", () => {
  if (typeof maintenanceText !== "undefined" && maintenanceText) {
    maintenanceText.textContent = "9V DC power supply: na-verify sa 9.33V para sa field enclosure power rail.";
  }
});

document.getElementById("railPauseBtn")?.addEventListener("click", () => {
  activateTab("tabWeatherLog");
});
