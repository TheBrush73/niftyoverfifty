// Next buses from Rush Main Street, from the NTA timetable (data/buses.json, refreshed nightly).
(function () {
  var boxes = document.querySelectorAll("[data-nextbus]");
  if (!boxes.length) return;

  function dublinNow() {
    // Current Dublin wall-clock time as "YYYY-MM-DDTHH:MM"
    var p = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Dublin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":" + p.minute;
  }
  function mins(a, b) { return Math.round((Date.parse(b + ":00Z") - Date.parse(a + ":00Z")) / 60000); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s || ""; return d.innerHTML; }

  function render(data) {
    var now = dublinNow();
    boxes.forEach(function (box) {
      var list = (data[box.getAttribute("data-nextbus")] || []).filter(function (d) { return d[0] >= now; }).slice(0, 3);
      if (!list.length) { box.innerHTML = "<p class=\"note\">No more buses listed. Check the live times below.</p>"; return; }
      box.innerHTML = "<ul>" + list.map(function (d) {
        var m = mins(now, d[0]);
        var day = d[0].slice(0, 10) === now.slice(0, 10) ? "" : " (" + new Date(d[0] + ":00").toLocaleDateString("en-IE", { weekday: "short" }) + ")";
        var soon = m <= 1 ? "due now" : (m < 60 ? "in " + m + " min" : "");
        return "<li><strong>" + d[0].slice(11) + day + "</strong> <span class=\"route\">" + esc(d[1]) + "</span> " + esc(d[2]) +
          (soon ? " <em>· " + soon + "</em>" : "") + "</li>";
      }).join("") + "</ul>";
    });
  }

  fetch("data/buses.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data.updated) throw new Error("no data");
      render(data);
      setInterval(function () { render(data); }, 60000);
    })
    .catch(function () {
      boxes.forEach(function (b) { b.innerHTML = "<p class=\"note\">Bus times aren't available just now. Use the live times below.</p>"; });
    });
})();
