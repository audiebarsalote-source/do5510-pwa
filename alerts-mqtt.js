function toOptionalNumber(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
}

function playAlertBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      audioCtx.close().catch(() => {});
    }, 220);
  } catch (e) {}
}

function triggerLowDoAlert(doValue, pondLabel) {
  const now = Date.now();
  if (doCard) doCard.classList.add("alert");
  if (alertBanner) {
    alertBanner.style.display = "block";
    alertBanner.textContent = `[${pondLabel}] LOW DISSOLVED OXYGEN ALERT (${Number(
      doValue
    ).toFixed(2)} mg/L < 0.50 mg/L)`;
  }

  if (now - lastAlertAt >= ALERT_COOLDOWN_MS) {
    lastAlertAt = now;
    playAlertBeep();
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(`Low DO Alert — ${pondLabel}`, {
        body: `DO dropped to ${Number(doValue).toFixed(2)} mg/L (below 0.50 mg/L)`
      });
    }
  }
}

function clearLowDoAlert() {
  if (doCard) doCard.classList.remove("alert");
  if (alertBanner) alertBanner.style.display = "none";
}

function handleTelemetryPayload(rawText) {
  if (MAINTENANCE_MODE) return;
  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch (e) {
    return;
  }
  if (!parsed || typeof parsed !== "object") return;

  const doNum = toOptionalNumber(parsed.do ?? parsed["DO (mg/L)"]);
  const tempNum = toOptionalNumber(parsed.temp ?? parsed["Temp (°C)"]);
  const rawTs =
    parsed.timestamp ?? parsed.Timestamp ?? new Date().toISOString();
  const pondTag = String(parsed.pond ?? parsed.Pond ?? activePond).trim();
  const weatherObj = extractWeatherMeta(parsed) || latestLiveWeather;

  if (doNum !== null) {
    if (doVal) doVal.textContent = doNum.toFixed(2);
    if (doNum < DO_ALERT_THRESHOLD) {
      triggerLowDoAlert(doNum, pondTag || activePond);
    } else {
      clearLowDoAlert();
    }
  }

  if (tempNum !== null && tempVal) {
    tempVal.textContent = tempNum.toFixed(1);
  }

  if (tsVal) tsVal.textContent = rawTs;
  if (freshVal) freshVal.textContent = "Live";
  if (connBadge) {
    connBadge.textContent = "Online";
    connBadge.className = "badge online";
  }

  addTelemetryPoint(rawTs, doNum, tempNum, true, pondTag, weatherObj);
}
