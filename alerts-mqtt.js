let lastAlertAt = typeof lastAlertAt === "number" ? lastAlertAt : 0;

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
  const cooldown = typeof ALERT_COOLDOWN_MS === "number" ? ALERT_COOLDOWN_MS : 60000;
  if (typeof doCard !== "undefined" && doCard) doCard.classList.add("alert");
  if (typeof alertBanner !== "undefined" && alertBanner) {
    alertBanner.style.display = "block";
    alertBanner.textContent = `[${pondLabel}] LOW DISSOLVED OXYGEN ALERT (${Number(
      doValue
    ).toFixed(2)} mg/L < 0.50 mg/L)`;
  }

  if (now - lastAlertAt >= cooldown) {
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
  if (typeof doCard !== "undefined" && doCard) doCard.classList.remove("alert");
  if (typeof alertBanner !== "undefined" && alertBanner) alertBanner.style.display = "none";
}

function handleTelemetryPayload(rawText) {
  if (typeof MAINTENANCE_MODE !== "undefined" && MAINTENANCE_MODE) return;
  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch (e) {
    return;
  }
  if (!parsed || typeof parsed !== "object") return;

  const fallbackPond =
    typeof activePond !== "undefined" && activePond
      ? activePond
      : typeof DEFAULT_POND_NAME !== "undefined"
        ? DEFAULT_POND_NAME
        : "DEV - ATB";

  const threshold =
    typeof DO_ALERT_THRESHOLD === "number" ? DO_ALERT_THRESHOLD : 0.5;

  const doNum = toOptionalNumber(parsed.do ?? parsed["DO (mg/L)"]);
  const tempNum = toOptionalNumber(parsed.temp ?? parsed["Temp (°C)"]);
  const rawTs =
    parsed.timestamp ?? parsed.Timestamp ?? new Date().toISOString();
  const pondTag = String(parsed.pond ?? parsed.Pond ?? fallbackPond).trim();
  const weatherObj =
    typeof extractWeatherMeta === "function"
      ? extractWeatherMeta(parsed) ||
        (typeof latestLiveWeather !== "undefined" ? latestLiveWeather : null)
      : typeof latestLiveWeather !== "undefined"
        ? latestLiveWeather
        : null;

  if (doNum !== null) {
    if (typeof doVal !== "undefined" && doVal) doVal.textContent = doNum.toFixed(2);
    if (doNum < threshold) {
      triggerLowDoAlert(doNum, pondTag || fallbackPond);
    } else {
      clearLowDoAlert();
    }
  }

  if (tempNum !== null && typeof tempVal !== "undefined" && tempVal) {
    tempVal.textContent = tempNum.toFixed(1);
  }

  if (typeof tsVal !== "undefined" && tsVal) tsVal.textContent = rawTs;
  if (typeof freshVal !== "undefined" && freshVal) freshVal.textContent = "Live";
  if (typeof connBadge !== "undefined" && connBadge) {
    connBadge.textContent = "Online";
    connBadge.className = "badge online";
  }

  if (typeof addTelemetryPoint === "function") {
    addTelemetryPoint(rawTs, doNum, tempNum, true, pondTag, weatherObj);
  }
}

(function initMqttTelemetry() {
  if (typeof mqtt === "undefined") {
    if (typeof connBadge !== "undefined" && connBadge) {
      connBadge.textContent = "MQTT Error";
      connBadge.className = "badge offline";
    }
    if (typeof freshVal !== "undefined" && freshVal) freshVal.textContent = "No MQTT Lib";
    return;
  }

  const brokerUrl =
    typeof BROKER_URL === "string" && BROKER_URL
      ? BROKER_URL
      : "wss://broker.hivemq.com:8884/mqtt";
  const mqttTopic =
    typeof TOPIC === "string" && TOPIC
      ? TOPIC
      : "aquaculture/do5510/telemetry";
  const isMaint = typeof MAINTENANCE_MODE !== "undefined" && MAINTENANCE_MODE;

  const clientId = "do5510-pwa-" + Math.random().toString(16).slice(2, 10);
  const client = mqtt.connect(brokerUrl, {
    clientId,
    clean: true,
    reconnectPeriod: 4000,
    connectTimeout: 10000
  });

  client.on("connect", () => {
    if (!isMaint && typeof connBadge !== "undefined" && connBadge) {
      connBadge.textContent = "Connected";
      connBadge.className = "badge online";
    }
    if (
      !isMaint &&
      typeof freshVal !== "undefined" &&
      freshVal &&
      freshVal.textContent === "Connecting..."
    ) {
      freshVal.textContent = "Waiting...";
    }
    client.subscribe(mqttTopic, { qos: 0 });
  });

  client.on("message", (topic, payload) => {
    if (topic !== mqttTopic) return;
    handleTelemetryPayload(payload.toString());
  });

  client.on("reconnect", () => {
    if (!isMaint && typeof connBadge !== "undefined" && connBadge) {
      connBadge.textContent = "Reconnecting";
      connBadge.className = "badge";
    }
  });

  client.on("offline", () => {
    if (!isMaint && typeof connBadge !== "undefined" && connBadge) {
      connBadge.textContent = "Offline";
      connBadge.className = "badge offline";
    }
  });

  client.on("error", () => {
    if (!isMaint && typeof connBadge !== "undefined" && connBadge) {
      connBadge.textContent = "Error";
      connBadge.className = "badge offline";
    }
  });
})();
