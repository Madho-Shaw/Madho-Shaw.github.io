(function () {
  var steps = [
    { wacc: "12%", name: "Module 2", npv: 1569, verdict: "Best choice at 12%: build all 5 MTPA at once." },
    { wacc: "12.68%", name: "+ Module 3", npv: 218, verdict: "Best choice at 12.68%: build all at once, just." },
    { wacc: "13.29%", name: "+ Module 4", npv: -859, verdict: "Best choice at 13.29%: build all at once only if the bad case is below 20% likely; otherwise don't build." }
  ];
  var ns = "http://www.w3.org/2000/svg";
  var box = document.getElementById("npv");
  var group = document.querySelector(".seg");
  var radios = group ? [].slice.call(group.querySelectorAll('[role="radio"]')) : [];
  var verdict = document.querySelector(".verdict");
  var table = document.querySelector("table.data");
  var bridge = document.getElementById("bridge");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var sel = steps.length - 1, bars = [], svg = null, lastW = 0;

  function fmt(v) { return (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-IN"); }

  function draw() {
    if (!box) return;
    var W = box.clientWidth;
    if (!W || W === lastW) return;
    lastW = W;
    if (svg) svg.remove();
    var H = 300, m = { t: 28, r: 4, b: 52, l: 52 };
    var pw = W - m.l - m.r, ph = H - m.t - m.b, lo = -1500, hi = 2000;
    var y = function (v) { return m.t + (hi - v) / (hi - lo) * ph; };
    var band = pw / steps.length, bw = Math.min(64, band * 0.46), r = 4;
    svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);
    var el = function (name, attrs, text) {
      var e = document.createElementNS(ns, name);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      if (text != null) e.textContent = text;
      svg.appendChild(e);
      return e;
    };
    [-1000, 0, 1000, 2000].forEach(function (t) {
      var yy = Math.round(y(t)) + 0.5;
      if (t !== 0) el("line", { x1: m.l, x2: W - m.r, y1: yy, y2: yy, "class": "npv-grid" });
      el("text", { x: m.l - 12, y: yy + 4, "text-anchor": "end", "class": "npv-axis" }, fmt(t));
    });
    bars = [];
    steps.forEach(function (d, i) {
      var cx = m.l + band * i + band / 2, x0 = cx - bw / 2, x1 = cx + bw / 2;
      var y0 = Math.round(y(0)) + 0.5, y1 = y(d.npv), up = d.npv >= 0, s = up ? 1 : -1;
      var p = "M" + x0 + "," + y0 + "V" + (y1 + s * r) + "Q" + x0 + "," + y1 + " " + (x0 + r) + "," + y1 +
        "H" + (x1 - r) + "Q" + x1 + "," + y1 + " " + x1 + "," + (y1 + s * r) + "V" + y0 + "Z";
      var delay = "--d:" + (i * 83) + "ms";
      bars.push(el("path", { d: p, "class": "npv-bar " + (up ? "up" : "down"), style: delay }));
      el("text", { x: cx, y: up ? y1 - 9 : y1 + 19, "text-anchor": "middle", "class": "npv-val", style: delay }, fmt(d.npv));
      el("text", { x: cx, y: H - 28, "text-anchor": "middle", "class": "npv-x" }, (band < 130 ? "" : "WACC ") + d.wacc);
      el("text", { x: cx, y: H - 9, "text-anchor": "middle", "class": "npv-axis" }, d.name);
      var hit = el("rect", { x: m.l + band * i, y: m.t, width: band, height: ph + m.b, "class": "npv-hit" });
      hit.addEventListener("mouseenter", function () { select(i); });
      hit.addEventListener("click", function () { select(i); });
    });
    var z = Math.round(y(0)) + 0.5;
    el("line", { x1: m.l, x2: W - m.r, y1: z, y2: z, "class": "npv-zero" });
    box.appendChild(svg);
    mark();
  }

  function mark() {
    bars.forEach(function (b, j) { b.classList.toggle("sel", j === sel); });
    if (table) {
      [].forEach.call(table.rows, function (row) {
        for (var c = 1; c < row.cells.length; c++) row.cells[c].classList.toggle("sel", c - 1 === sel);
      });
    }
  }

  function say(text) {
    if (!verdict) return;
    var cur = verdict.lastElementChild;
    if (cur && cur.textContent === text) return;
    var n = document.createElement("span");
    n.textContent = text;
    if (!cur || reduce.matches) { verdict.textContent = ""; verdict.appendChild(n); return; }
    n.className = "gone";
    verdict.appendChild(n);
    void n.offsetWidth;
    n.className = "";
    cur.className = "gone";
    setTimeout(function () { if (cur.parentNode) cur.parentNode.removeChild(cur); }, 200);
  }

  function select(i, focus) {
    sel = i;
    radios.forEach(function (b, j) {
      b.setAttribute("aria-checked", j === i ? "true" : "false");
      b.tabIndex = j === i ? 0 : -1;
    });
    if (focus && radios[i]) radios[i].focus();
    mark();
    say(steps[i].verdict);
  }

  radios.forEach(function (b, i) { b.addEventListener("click", function () { select(i); }); });
  if (group) {
    group.addEventListener("keydown", function (e) {
      var i = sel, n = steps.length;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") i = (sel + 1) % n;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") i = (sel + n - 1) % n;
      else if (e.key === "Home") i = 0;
      else if (e.key === "End") i = n - 1;
      else return;
      e.preventDefault();
      select(i, true);
    });
  }

  function once(el, cls) {
    if (!el) return;
    if (reduce.matches || !("IntersectionObserver" in window)) { el.classList.add(cls); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { el.classList.add(cls); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(el);
  }

  draw();
  select(sel);
  once(box, "grown");
  once(bridge, "go");
  var t;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(draw, 120); });
})();
