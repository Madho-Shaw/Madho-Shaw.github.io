(function () {
  var root = document.documentElement;
  var osLight = window.matchMedia("(prefers-color-scheme: light)");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var metas = [].slice.call(document.querySelectorAll('meta[name="theme-color"]'));
  metas.forEach(function (m) { m.dataset.os = m.content; });

  function stored() {
    try { return localStorage.getItem("theme"); } catch (e) { return null; }
  }
  function os() { return osLight.matches ? "light" : "dark"; }

  var themeBtn = document.querySelector(".theme");
  function sync() {
    var t = root.dataset.theme, s = stored();
    if (themeBtn) {
      var label = t === "dark" ? "Switch to light theme" : "Switch to dark theme";
      themeBtn.setAttribute("aria-label", label);
      themeBtn.title = label;
    }
    metas.forEach(function (m) {
      m.content = s ? (s === "light" ? "#F3F3F3" : "#000000") : m.dataset.os;
    });
  }
  function apply(t) {
    root.dataset.theme = t;
    try {
      if (t === os()) localStorage.removeItem("theme");
      else localStorage.setItem("theme", t);
    } catch (e) {}
    sync();
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      if (!document.startViewTransition || reduce.matches) { apply(next); return; }
      root.classList.add("theming");
      var vt = document.startViewTransition(function () { apply(next); });
      vt.finished.then(done, done);
      function done() { root.classList.remove("theming"); }
    });
  }
  osLight.addEventListener("change", function () {
    if (!stored()) { root.dataset.theme = os(); sync(); }
  });
  sync();

  var nav = document.querySelector(".nav");
  if (nav) {
    var links = {}, order = [];
    [].forEach.call(nav.querySelectorAll("a"), function (a) {
      if (a.pathname !== location.pathname || !a.hash) return;
      var s = document.getElementById(a.hash.slice(1));
      if (s) { links[s.id] = a; order.push(a); }
    });
    if (order.length && "IntersectionObserver" in window) {
      var pill = document.createElement("span");
      pill.className = "pill";
      pill.setAttribute("aria-hidden", "true");
      nav.appendChild(pill);
      var current = null, lockUntil = 0;
      var place = function (a) {
        if (a === current) return;
        if (current) current.classList.remove("on");
        var wasOn = !!current;
        current = a;
        if (!a) { pill.classList.remove("on"); return; }
        a.classList.add("on");
        if (!wasOn) pill.classList.add("jump");
        pill.style.setProperty("--x", (a.offsetLeft + a.offsetWidth / 2 - 8) + "px");
        pill.classList.add("on");
        if (!wasOn) { void pill.offsetWidth; pill.classList.remove("jump"); }
      };
      var reposition = function () {
        if (!current) return;
        pill.classList.add("jump");
        pill.style.setProperty("--x", (current.offsetLeft + current.offsetWidth / 2 - 8) + "px");
        void pill.offsetWidth;
        pill.classList.remove("jump");
      };
      var atEnd = function () {
        var h = document.documentElement.scrollHeight;
        return h > window.innerHeight + 8 && window.innerHeight + window.scrollY >= h - 4;
      };
      var io = new IntersectionObserver(function (entries) {
        if (Date.now() < lockUntil) return;
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          place(links[e.target.id] || null);
        });
        if (atEnd()) place(order[order.length - 1]);
      }, { rootMargin: "-40% 0px -55% 0px" });
      [].forEach.call(document.querySelectorAll("main > section"), function (s) { io.observe(s); });
      window.addEventListener("scroll", function () {
        if (Date.now() >= lockUntil && atEnd()) place(order[order.length - 1]);
      }, { passive: true });
      order.forEach(function (a) {
        a.addEventListener("click", function () { lockUntil = Date.now() + 900; place(a); });
      });
      window.addEventListener("resize", reposition);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(reposition);
    }
  }

  var status = document.getElementById("copy-status");
  [].forEach.call(document.querySelectorAll("[data-copy]"), function (b) {
    if (!navigator.clipboard || !window.isSecureContext) { b.hidden = true; return; }
    var t;
    b.addEventListener("click", function () {
      navigator.clipboard.writeText(b.dataset.copy).then(function () {
        b.classList.add("done");
        if (status) status.textContent = "Email address copied";
        clearTimeout(t);
        t = setTimeout(function () {
          b.classList.remove("done");
          if (status) status.textContent = "";
        }, 1500);
      }, function () {});
    });
  });

  var wide = window.matchMedia("(min-width: 1100px)");
  var refs = [].slice.call(document.querySelectorAll(".sn-ref"));
  function snMode() {
    refs.forEach(function (r) {
      var n = document.getElementById(r.getAttribute("aria-controls"));
      if (wide.matches) { r.tabIndex = -1; r.removeAttribute("aria-expanded"); }
      else { r.tabIndex = 0; r.setAttribute("aria-expanded", n && n.classList.contains("open") ? "true" : "false"); }
    });
  }
  refs.forEach(function (r) {
    r.addEventListener("click", function () {
      if (wide.matches) return;
      var n = document.getElementById(r.getAttribute("aria-controls"));
      if (!n) return;
      var open = n.classList.toggle("open");
      r.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  if (refs.length) { snMode(); wide.addEventListener("change", snMode); }

  var hs = [].slice.call(document.querySelectorAll("main h2"));
  hs.forEach(function (h) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("class", "squig"); s.setAttribute("viewBox", "0 0 124 10");
    s.setAttribute("preserveAspectRatio", "none"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    s.innerHTML = '<path pathLength="1" d="M2 7C14 3 22 9 34 6S56 2 70 6 94 9 106 5 118 4 122 6"/>';
    h.appendChild(s);
  });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.querySelector(".squig").classList.add("drawn"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -15% 0px" });
    hs.forEach(function (h) { io.observe(h); });
  } else {
    hs.forEach(function (h) { h.querySelector(".squig").classList.add("drawn"); });
  }
})();
