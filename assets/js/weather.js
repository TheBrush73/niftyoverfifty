// Weather warning banner (every page) and forecast cards (home page).
// Reads data/weather.json, which GitHub refreshes every 30 minutes.
(function () {
  var ICONS = {
    0: ["☀️", "Sunny"], 1: ["🌤️", "Mostly sunny"], 2: ["⛅", "Sunny spells"], 3: ["☁️", "Cloudy"],
    45: ["🌫️", "Fog"], 48: ["🌫️", "Freezing fog"],
    51: ["🌦️", "Light drizzle"], 53: ["🌦️", "Drizzle"], 55: ["🌧️", "Heavy drizzle"],
    56: ["🌧️", "Freezing drizzle"], 57: ["🌧️", "Freezing drizzle"],
    61: ["🌦️", "Light rain"], 63: ["🌧️", "Rain"], 65: ["🌧️", "Heavy rain"],
    66: ["🌧️", "Freezing rain"], 67: ["🌧️", "Freezing rain"],
    71: ["🌨️", "Light snow"], 73: ["🌨️", "Snow"], 75: ["❄️", "Heavy snow"], 77: ["🌨️", "Snow grains"],
    80: ["🌦️", "Showers"], 81: ["🌧️", "Heavy showers"], 82: ["⛈️", "Violent showers"],
    85: ["🌨️", "Snow showers"], 86: ["❄️", "Heavy snow showers"],
    95: ["⛈️", "Thunderstorms"], 96: ["⛈️", "Thunder and hail"], 99: ["⛈️", "Thunder and hail"]
  };
  var WARN_ICON = { wind: "💨", rain: "🌧️", snow: "❄️", ice: "🧊", "low temperature": "🥶", thunder: "⛈️", fog: "🌫️", "high temperature": "🌡️", coastal: "🌊" };

  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; }
  function when(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleString("en-IE", { weekday: "short", hour: "numeric", minute: "2-digit", timeZone: "Europe/Dublin" });
  }
  function dayName(dateStr, i) {
    if (i === 0) return "Today";
    if (i === 1) return "Tomorrow";
    return new Date(dateStr + "T12:00:00").toLocaleDateString("en-IE", { weekday: "long" });
  }

  function showBanner(warnings) {
    var el = document.getElementById("weather-banner");
    if (!el || !warnings || !warnings.length) return;
    el.innerHTML = warnings.map(function (w) {
      var type = (w.type || "").toLowerCase().replace(/^\d+;\s*/, "");
      var icon = "⚠️";
      Object.keys(WARN_ICON).forEach(function (k) { if (type.indexOf(k) > -1) icon = WARN_ICON[k]; });
      var level = w.level.charAt(0).toUpperCase() + w.level.slice(1);
      var headline = w.headline || ("Status " + level + " weather warning for Dublin");
      var until = w.expiry ? " · until " + when(w.expiry) : "";
      return '<div class="banner banner-warn ' + esc(w.level) + '" role="alert"><div class="wrap">' +
        '<span class="icon" aria-hidden="true">' + icon + "</span>" +
        "<span>" + esc(headline) + '<span class="when">' + esc(until) + "</span></span>" +
        '<a href="https://www.met.ie/warnings">Details on met.ie</a></div></div>';
    }).join("");
    el.hidden = false;
  }

  function showForecast(days, updated) {
    var el = document.getElementById("forecast");
    if (!el) return;
    if (!days || !days.length) {
      el.innerHTML = '<p>The forecast isn\'t available just now. See <a href="https://www.met.ie/weather-forecast/rush-dublin">met.ie</a>.</p>';
      return;
    }
    el.innerHTML = days.map(function (d, i) {
      var ic = ICONS[d.code] || ["🌡️", "Mixed"];
      var windy = d.gust >= 65 ? " · <strong>Very windy</strong>" : (d.gust >= 50 ? " · Windy" : "");
      return '<div class="day">' +
        '<div class="name">' + esc(dayName(d.date, i)) + "</div>" +
        '<div class="sym" aria-hidden="true">' + ic[0] + "</div>" +
        '<div class="desc">' + esc(ic[1]) + "</div>" +
        '<div class="temps">' + Math.round(d.max) + "° <small>/ low " + Math.round(d.min) + "°</small></div>" +
        '<div class="extra">Rain chance ' + Math.round(d.rain || 0) + "% · Gusts " + Math.round(d.gust) + " km/h" + windy + "</div>" +
        "</div>";
    }).join("");
    var note = document.getElementById("weather-note");
    if (note && updated) {
      var age = (Date.now() - new Date(updated)) / 36e5;
      note.insertAdjacentHTML("afterbegin", "Updated " + esc(when(updated)) + ". " +
        (age > 6 ? "<strong>This may be out of date.</strong> " : ""));
    }
  }

  function showPill(days, warnings) {
    var el = document.getElementById("wx-pill");
    if (!el || !days || !days.length) return;
    var d = days[0], ic = ICONS[d.code] || ["🌡️", "Mixed"];
    var txt = ic[0] + " Rush today " + Math.round(d.max) + "°";
    if (d.gust >= 50) txt += " · Windy";
    else if ((d.rain || 0) >= 50) txt += " · Rain likely";
    if (warnings && warnings.length) { el.className += " " + warnings[0].level; txt = "⚠️ " + txt; }
    el.innerHTML = esc(txt);
    el.title = ic[1] + ", high " + Math.round(d.max) + "°, low " + Math.round(d.min) + "°. Tap for the full Met Éireann forecast.";
    el.hidden = false;
  }

  fetch("data/weather.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) { showBanner(data.warnings); showPill(data.forecast, data.warnings); showForecast(data.forecast, data.updated); })
    .catch(function () { showForecast(null); });
})();
