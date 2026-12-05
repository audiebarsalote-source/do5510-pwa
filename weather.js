function describeWeatherCode(code) {
  if (code === null || code === undefined || code === "") return "";
  const c = Number(code);
  if (Number.isNaN(c)) return String(code);
  if (c === 0) return "Clear sky";
  if (c === 1 || c === 2 || c === 3) return "Partly cloudy / Overcast";
  if (c === 45 || c === 48) return "Foggy";
  if (c >= 51 && c <= 57) return "Drizzle";
  if (c >= 61 && c <= 67) return "Rain";
  if (c >= 80 && c <= 82) return "Rain showers";
  if (c >= 95) return "Thunderstorm";
  return "Code " + c;
}

function extractWeatherMeta(rawObj) {
  if (!rawObj || typeof rawObj !== "object") return null;
  const airTemp = toOptionalNumber(
    rawObj.airTemp ?? rawObj.air_temp ?? rawObj["Air Temp (°C)"]
  );
  const rainProb = toOptionalNumber(
    rawObj.rainProb ?? rawObj.rain_prob ?? rawObj["Rain Prob (%)"]
  );
  const precip = toOptionalNumber(
    rawObj.precip ?? rawObj["Precip (mm)"]
  );
  const wind = toOptionalNumber(rawObj.wind ?? rawObj["Wind (km/h)"]);
  const weatherCode = toOptionalNumber(
    rawObj.weatherCode ?? rawObj.weather_code ?? rawObj["Weather Code"]
  );

  if (
    airTemp === null &&
    rainProb === null &&
    precip === null &&
    wind === null &&
    weatherCode === null
  ) {
    return null;
  }
  return { airTemp, rainProb, precip, wind, weatherCode };
}

async function fetchWeatherWidget() {
  try {
    if (weatherCond) weatherCond.textContent = "Updating forecast...";
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${SITE_LAT}&longitude=${SITE_LON}&current=temperature_2m,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability&forecast_days=2&timezone=Asia%2FManila`;
    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json();

    const current = data.current || {};
    const hourlyTimes = (data.hourly && data.hourly.time) || [];
    const hourlyTemps = (data.hourly && data.hourly.temperature_2m) || [];
    const hourlyProbs = (data.hourly && data.hourly.precipitation_probability) || [];

    const nowHourIsoPrefix = new Date()
      .toLocaleString("sv-SE", { timeZone: "Asia/Manila" })
      .slice(0, 13);
    let startIdx = hourlyTimes.findIndex((t) => t.startsWith(nowHourIsoPrefix));
    if (startIdx < 0) startIdx = 0;

    const currentRainProb =
      hourlyProbs[startIdx] !== undefined ? Number(hourlyProbs[startIdx]) : null;
    const airTempNum = toOptionalNumber(current.temperature_2m);
    const precipNum = toOptionalNumber(current.precipitation);
    const windNum = toOptionalNumber(current.wind_speed_10m);
    const codeNum = toOptionalNumber(current.weather_code);

    latestLiveWeather = {
      airTemp: airTempNum,
      rainProb: currentRainProb,
      precip: precipNum,
      wind: windNum,
      weatherCode: codeNum
    };

    if (weatherCond) {
      weatherCond.textContent = `${describeWeatherCode(codeNum)} • Precip: ${
        precipNum ?? 0
      } mm`;
    }
    if (wAirTemp) {
      wAirTemp.textContent =
        airTempNum !== null ? `${airTempNum.toFixed(1)} °C` : "-- °C";
    }
    if (wRainProb) {
      wRainProb.textContent =
        currentRainProb !== null ? `${currentRainProb} %` : "-- %";
    }
    if (wWind) {
      wWind.textContent =
        windNum !== null ? `${windNum.toFixed(1)} km/h` : "-- km/h";
    }

    const slots = [];
    for (let i = startIdx; i < Math.min(startIdx + 6, hourlyTimes.length); i++) {
      const label = hourlyTimes[i].slice(11, 16);
      const tVal =
        hourlyTemps[i] !== undefined ? `${Math.round(hourlyTemps[i])}°` : "--";
      const rVal =
        hourlyProbs[i] !== undefined ? `${hourlyProbs[i]}%` : "--";
      slots.push(`
        <div class="hour-pill">
          <div class="h-time">${label}</div>
          <div class="h-temp">${tVal}</div>
          <div class="h-rain">💧${rVal}</div>
        </div>
      `);
    }
    if (weatherHourly) weatherHourly.innerHTML = slots.join("");
    const updatedAt = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
    if (weatherMeta) {
      weatherMeta.textContent = `Updated ${updatedAt} • Also auto-saved on 15-min Sheet logs`;
    }
  } catch (err) {
    if (weatherCond) {
      weatherCond.textContent = "Weather forecast unavailable (offline)";
    }
  }
}
