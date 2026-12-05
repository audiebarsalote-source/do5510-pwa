function parseTimestampMs(rawTs) {
  if (!rawTs) return Date.now();
  const normalized = String(rawTs).trim().replace(" ", "T");
  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

function formatLabelForTf(tsMs, tf) {
  const d = new Date(tsMs);
  if (tf === "1m" || tf === "5m" || tf === "10m" || tf === "15m" || tf === "30m") {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }
  if (tf === "1h" || tf === "4h" || tf === "1d") {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function savePointsToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pointsBuffer));
  } catch (e) {}
}

function loadPointsFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      pointsBuffer = parsed.filter((pt) => pt && typeof pt.tsMs === "number");
    }
  } catch (e) {
    pointsBuffer = [];
  }
}

function normalizeAndPrunePoints() {
  pointsBuffer.sort((a, b) => a.tsMs - b.tsMs);
  const deduped = [];
  for (const pt of pointsBuffer) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.tsMs === pt.tsMs && normalizePondKey(prev.pond) === normalizePondKey(pt.pond)) {
      deduped[deduped.length - 1] = {
        ...prev,
        ...pt,
        weather: pt.weather || prev.weather || null
      };
    } else {
      deduped.push(pt);
    }
  }
  const minKeepMs = Date.now() - ONE_YEAR_MS;
  pointsBuffer = deduped
    .filter((pt) => pt.tsMs >= minKeepMs)
    .slice(-MAX_STORED_POINTS);
}

function renderChartForTimeframe(extraMsg = "") {
  lastStatusExtra = extraMsg;
  const nowMs = Date.now();
  const cutoffMs = nowMs - selectedWindowMs;
  const activeKey = normalizePondKey(activePond);

  visiblePoints = pointsBuffer.filter((pt) => {
    if (pt.tsMs < cutoffMs) return false;
    if (!filterByActivePond) return true;
    return normalizePondKey(pt.pond) === activeKey;
  });

  if (typeof telemetryChart !== "undefined" && telemetryChart) {
    telemetryChart.data.labels = visiblePoints.map((pt) => formatLabelForTf(pt.tsMs, selectedTf));
    telemetryChart.data.datasets[0].data = visiblePoints.map((pt) =>
      Number.isNaN(pt.doNum) ? null : pt.doNum
    );
    telemetryChart.data.datasets[1].data = visiblePoints.map(() => DO_ALERT_THRESHOLD);
    telemetryChart.data.datasets[2].data = visiblePoints.map((pt) =>
      Number.isNaN(pt.tempNum) ? null : pt.tempNum
    );
    telemetryChart.update();
  }

  const scopeLabel = filterByActivePond ? `Pond: ${activePond}` : `All Ponds (Active: ${activePond})`;
  const suffix = extraMsg ? ` • ${extraMsg}` : "";
  if (chartStatus) {
    chartStatus.textContent = `${scopeLabel} • Timeframe: ${selectedTf} • Showing ${visiblePoints.length} point(s) (Saved: ${pointsBuffer.length})${suffix}`;
  }
}

function addTelemetryPoint(rawTs, doNum, tempNum, persist = true, pondTag = "", weatherObj = null) {
  const tsMs = parseTimestampMs(rawTs);
  const resolvedPond = String(pondTag || "").trim();
  pointsBuffer.push({
    tsMs,
    rawTs: rawTs || "",
    pond: resolvedPond,
    doNum: Number.isNaN(Number(doNum)) ? NaN : Number(doNum),
    tempNum: Number.isNaN(Number(tempNum)) ? NaN : Number(tempNum),
    weather: extractWeatherMeta(weatherObj)
  });
  normalizeAndPrunePoints();
  if (persist) savePointsToStorage();
  renderChartForTimeframe(lastStatusExtra);
}

async function fetchSheetHistory() {
  if (!WEB_APP_URL) {
    renderChartForTimeframe("Local cache active");
    return;
  }
  try {
    if (chartStatus) {
      chartStatus.textContent = `Pond: ${activePond} • Timeframe: ${selectedTf} • Syncing history from Sheet...`;
    }
    const res = await fetch(WEB_APP_URL, { cache: "no-store" });
    const json = await res.json();
    if (!json.ok || !Array.isArray(json.rows)) {
      renderChartForTimeframe("Sheet sync returned no rows");
      return;
    }
    for (const r of json.rows) {
      const rowPond = r.pond ?? r.Pond ?? "";
      const rowWeather = extractWeatherMeta(r);
      addTelemetryPoint(
        r.timestamp ?? r.Timestamp,
        r.do ?? r["DO (mg/L)"],
        r.temp ?? r["Temp (°C)"],
        false,
        rowPond,
        rowWeather
      );
    }
    savePointsToStorage();
    renderChartForTimeframe(`Synced ${json.rows.length} sheet row(s)`);
  } catch (err) {
    renderChartForTimeframe("Using saved local points (Sheet sync offline/blocked)");
  }
}
