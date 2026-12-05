function normalizePondKey(name) {
  return String(name || "").trim().toUpperCase();
}

function applyPondName(newName, persist = true) {
  const cleaned = String(newName || "").trim() || DEFAULT_POND_NAME;
  activePond = cleaned;
  if (pondInput) pondInput.value = cleaned;
  if (pondBadge) pondBadge.textContent = `Pond: ${cleaned}`;
  document.title = `${cleaned} • DO-5510 Live Telemetry`;
  if (persist) {
    try {
      localStorage.setItem(POND_STORAGE_KEY, cleaned);
    } catch (e) {}
  }
  if (typeof renderChartForTimeframe === "function") {
    renderChartForTimeframe(lastStatusExtra);
  }
}

function loadPondName() {
  try {
    const saved = localStorage.getItem(POND_STORAGE_KEY);
    applyPondName(saved || DEFAULT_POND_NAME, false);
  } catch (e) {
    applyPondName(DEFAULT_POND_NAME, false);
  }
}
