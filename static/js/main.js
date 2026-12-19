/* TC-APD project page interactions. No dependencies. */
(function () {
  "use strict";

  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SVGNS = "http://www.w3.org/2000/svg";

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function svg(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function onVisible(node, cb, opts) {
    if (!("IntersectionObserver" in window)) { cb(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { io.disconnect(); cb(); }
      });
    }, opts || { threshold: 0.35 });
    io.observe(node);
  }

  /* ---------------- nav, progress, to-top, reveal ---------------- */
  var nav = $("#nav"), progress = $("#progress"), toTop = $("#to-top"), hero = $(".hero");
  var sections = $$("main section[id]");
  var navLinks = $$(".nav-links a");
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    var past = y > hero.offsetHeight - 80;
    nav.classList.toggle("show", past);
    toTop.classList.toggle("show", past);
    var current = null;
    sections.forEach(function (s) { if (s.offsetTop - 120 <= y) current = s.id; });
    navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + current); });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

  if ("IntersectionObserver" in window && !REDUCED) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); rio.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(function (n) { rio.observe(n); });
  } else {
    $$(".reveal").forEach(function (n) { n.classList.add("in"); });
  }

  /* ---------------- hero counters ---------------- */
  function countUp(node, delay) {
    var to = parseFloat(node.dataset.to), dec = parseInt(node.dataset.dec || "0", 10);
    if (REDUCED) { node.textContent = to.toFixed(dec); return; }
    var dur = 1600, start = null;
    setTimeout(function () {
      function tick(ts) {
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / dur), e = 1 - Math.pow(1 - p, 3);
        node.textContent = (to * e).toFixed(dec);
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }, delay);
  }
  $$(".count").forEach(function (n, i) { countUp(n, 700 + i * 120); });

  /* ---------------- motivation animation ---------------- */
  (function motivation() {
    var svgEl = $("#mot-svg");
    if (!svgEl) return;
    // Final-consistency rate per confidence bin (width 0.1), pooled over all tokens (analysis_confidence.ipynb).
    var BINS = [0.093932, 0.187738, 0.346395, 0.498214, 0.622893, 0.734089, 0.849984, 0.92661, 0.972121, 0.996823];
    // Final-consistency rate of individual tokens at confidence in [0.675, 0.725] (paper Fig. 4b).
    var TOKS = [["We", 0.965], ["L", 0.921], ["friends", 0.889], ["John", 0.850], ["/week", 0.776]];
    var REF = 0.70, MID = 0.889, ZOOM = 0.70;
    var VW = 620, VH = 380, ML = 52, MR = 16, MT = 18, MB = 48;
    svgEl.setAttribute("viewBox", "0 0 " + VW + " " + VH);
    var sx = function (c) { return ML + c * (VW - ML - MR); };
    var st = { d0: 0, grow: 0, spread: 0 };   // y-domain lower bound, bar growth, dot spread
    function sy(r) { return VH - MB - (r - st.d0) / (1 - st.d0) * (VH - MT - MB); }

    var defs = svg("defs", {}, svgEl);
    var clip = svg("clipPath", { id: "mot-clip" }, defs);
    svg("rect", { x: ML, y: MT - 12, width: VW - ML - MR, height: VH - MT - MB + 12 }, clip);
    var gGrid = svg("g", { "class": "axis" }, svgEl);
    [0, 0.2, 0.4, 0.6, 0.8, 1].forEach(function (c) {
      svg("text", { x: sx(c), y: VH - MB + 18, "text-anchor": "middle" }, svgEl).setAttribute("class", "axis-x");
    });
    $$("text.axis-x", svgEl).forEach(function (t, k) { t.textContent = (k * 0.2).toFixed(1); t.setAttribute("style", "fill:#64748b;font-size:11px"); });
    svg("text", { "class": "axis-title", x: ML + (VW - ML - MR) / 2, y: VH - 8, "text-anchor": "middle" }, svgEl).textContent = "Confidence of the intermediate prediction";
    svg("text", { "class": "axis-title", transform: "translate(13," + (MT + (VH - MT - MB) / 2) + ") rotate(-90)", "text-anchor": "middle" }, svgEl).textContent = "Final-consistency rate";
    var zoomNote = svg("text", { "class": "zoom-note fade", x: VW - MR, y: MT - 4, "text-anchor": "end", opacity: 0 }, svgEl);
    zoomNote.textContent = "y-axis zoomed to 70–100%";
    var gPlot = svg("g", { "clip-path": "url(#mot-clip)" }, svgEl);
    var bw = (VW - ML - MR) / 10;
    var bars = BINS.map(function (r, k) {
      var b = svg("rect", { "class": "mbar", x: sx(k / 10) + 2, width: bw - 4, rx: 4 }, gPlot);
      svg("title", {}, b).textContent = "Confidence " + (k / 10).toFixed(1) + "–" + ((k + 1) / 10).toFixed(1) + ": " + (r * 100).toFixed(1) + "% final-consistent";
      return b;
    });
    var x0 = sx(REF);
    var ref = svg("line", { "class": "mref fade", x1: x0, x2: x0, y1: MT, y2: VH - MB, opacity: 0 }, svgEl);
    var refLbl = svg("text", { "class": "mref-lbl fade", x: x0 + 8, y: VH - MB - 10, opacity: 0 }, svgEl);
    refLbl.textContent = "same confidence ≈ 0.70";
    var spread = svg("rect", { "class": "mspread fade", x: x0 - 13, width: 26, rx: 10, opacity: 0 }, svgEl);
    var LX = x0 - 30;
    var dots = [], labs = [], leads = [];
    TOKS.forEach(function (t) {
      leads.push(svg("line", { "class": "mlead fade", opacity: 0 }, svgEl));
      var g = svg("g", { "class": "mdot fade", opacity: 0 }, svgEl);
      var c = svg("circle", { cx: x0, r: 7 }, g);
      svg("title", {}, g).textContent = t[0] + ": " + (t[1] * 100).toFixed(1) + "% final-consistent at confidence ≈ 0.70";
      dots.push(c);
      var tx = svg("text", { "class": "mlab fade", x: LX, "text-anchor": "end", opacity: 0 }, svgEl);
      tx.innerHTML = t[0] + ' <tspan class="v">' + (t[1] * 100).toFixed(1) + '%</tspan>';
      labs.push(tx);
    });

    function render() {
      // grid + y ticks for the current domain
      while (gGrid.firstChild) gGrid.removeChild(gGrid.firstChild);
      var range = 1 - st.d0, stp = range > 0.6 ? 0.25 : (range > 0.4 ? 0.1 : 0.05);
      for (var r = Math.ceil(st.d0 / stp - 1e-9) * stp; r <= 1 + 1e-9; r += stp) {
        svg("line", { "class": "gridl", x1: ML, x2: VW - MR, y1: sy(r), y2: sy(r) }, gGrid);
        svg("text", { x: ML - 8, y: sy(r) + 4, "text-anchor": "end" }, gGrid).textContent = Math.round(r * 100) + "%";
      }
      var base = VH - MB;
      bars.forEach(function (b, k) {
        var top = sy(st.d0 + (BINS[k] - st.d0) * 1) ;
        var h = Math.max(0, (base - top)) * Math.min(1, Math.max(0, st.grow * 10 - k * 0.9));
        b.setAttribute("y", base - h); b.setAttribute("height", h);
      });
      var ys = TOKS.map(function (t) { return sy(MID + (t[1] - MID) * st.spread); });
      dots.forEach(function (c, k) { c.setAttribute("cy", ys[k]); });
      spread.setAttribute("y", Math.min.apply(null, ys) - 12);
      spread.setAttribute("height", Math.max.apply(null, ys) - Math.min.apply(null, ys) + 24);
      var ly = ys.slice();
      for (var it = 0; it < 30; it++) {
        for (var k = 1; k < ly.length; k++) if (ly[k] - ly[k - 1] < 18) { var d = (18 - (ly[k] - ly[k - 1])) / 2; ly[k] += d; ly[k - 1] -= d; }
      }
      labs.forEach(function (t, k) { t.setAttribute("y", ly[k] + 4); });
      leads.forEach(function (l, k) { l.setAttribute("x1", x0 - 9); l.setAttribute("y1", ys[k]); l.setAttribute("x2", LX + 4); l.setAttribute("y2", ly[k]); });
    }
    var gen = 0;
    function tween(key, to, dur, done) {
      var from = st[key], t0 = null, my = gen;
      if (REDUCED || !dur) { st[key] = to; render(); if (done) done(); return; }
      function f(ts) {
        if (my !== gen) return;
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        st[key] = from + (to - from) * e; render();
        if (p < 1) raf = requestAnimationFrame(f); else if (done) done();
      }
      raf = requestAnimationFrame(f);
    }
    var steps = $$(".mot-steps li"), timers = [], raf = null;
    function later(fn, ms) { timers.push(setTimeout(fn, REDUCED ? 0 : ms)); }
    function show(nodes, on) { nodes.forEach(function (n) { n.setAttribute("opacity", on ? 1 : 0); }); }
    function step(k) { steps.forEach(function (li, j) { li.classList.toggle("on", j <= k); }); }
    function play() {
      timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); gen++;
      st.d0 = 0; st.grow = 0; st.spread = 0; render();
      step(-1);
      bars.forEach(function (b) { b.classList.remove("dim"); });
      show([ref, refLbl, spread, zoomNote].concat(leads, labs, $$(".mdot", svgEl)), false);
      later(function () { step(0); tween("grow", 1, 1500); }, 150);
      later(function () {
        show([ref, refLbl], true);
        bars.forEach(function (b, k) { if (k !== 6 && k !== 7) b.classList.add("dim"); });
      }, 2000);
      later(function () { show($$(".mdot", svgEl), true); }, 2500);
      later(function () {
        step(1);
        show([zoomNote, spread], true);
        tween("d0", ZOOM, 1400);
        later(function () { tween("spread", 1, 1200); }, 200);
      }, 3200);
      later(function () { show(leads.concat(labs), true); }, 4500);
      later(function () { step(2); }, 6200);
    }
    render();
    $("#mot-replay").addEventListener("click", play);
    onVisible($("#mot"), play, { threshold: 0.4 });
  })();

  /* ---------------- method demo (paper Fig. 1) ---------------- */
  (function demo() {
    var root = $("#demo");
    if (!root) return;
    var DATA = [
      { tok: "The", c: 0.97, t: 0.79 },
      { tok: "price", c: 0.85, t: 0.56 },
      { tok: "is", c: 0.39, t: 0.88 },
      { tok: "$", c: 0.39, t: 0.90 },
      { tok: "10", c: 0.88, t: 0.85 }
    ];
    var GLOBAL = 0.90;
    var inRow = $("#demo-input"), predRow = $("#demo-pred"), barRow = $("#demo-bars"), outRow = $("#demo-out");
    var preds = [], gauges = [], outs = [];
    DATA.forEach(function (d) {
      inRow.appendChild(el("div", "tok mask", "[MASK]"));
      var p = el("div", "tok pred", d.tok); predRow.appendChild(p); preds.push(p);
      var g = el("div", "gauge");
      g.innerHTML = '<div class="gauge-track"><div class="gauge-fill"></div></div>' +
        '<div class="gauge-thr"></div><span class="gauge-conf">' + d.c.toFixed(2) + '</span>' +
        '<span class="gauge-mark"></span>';
      barRow.appendChild(g); gauges.push(g);
      var o = el("div", "tok out", "[MASK]"); outRow.appendChild(o); outs.push(o);
    });
    var chips = $$(".chip[data-tok]", root);
    var countEl = $("#demo-count");
    var mode = "token", timers = [], auto = true, autoTimer = null;

    function later(fn, ms) { timers.push(setTimeout(fn, REDUCED ? 0 : ms)); }
    function setThresholds() {
      DATA.forEach(function (d, i) {
        var thr = mode === "global" ? GLOBAL : d.t;
        var m = gauges[i].querySelector(".gauge-thr");
        m.style.left = (thr * 100) + "%";
        m.setAttribute("data-v", "τ " + thr.toFixed(2));
        m.setAttribute("data-s", thr.toFixed(2));
      });
    }
    function run() {
      timers.forEach(clearTimeout); timers = [];
      root.classList.toggle("global", mode === "global");
      $$(".seg-btn", root).forEach(function (b) { b.classList.toggle("active", b.dataset.mode === mode); });
      chips.forEach(function (c) { c.classList.remove("hot"); });
      preds.forEach(function (p) { p.classList.remove("on"); });
      gauges.forEach(function (g) {
        g.classList.remove("pass", "fail", "done");
        g.querySelector(".gauge-fill").style.width = "0";
      });
      outs.forEach(function (o) { o.classList.remove("commit"); o.textContent = "[MASK]"; });
      setThresholds();
      var n = 0;
      DATA.forEach(function (d, i) {
        later(function () { preds[i].classList.add("on"); }, 150 + i * 110);
        later(function () { gauges[i].querySelector(".gauge-fill").style.width = (d.c * 100) + "%"; }, 750 + i * 90);
        var thr = mode === "global" ? GLOBAL : d.t, pass = d.c >= thr;
        if (pass) n++;
        later(function () {
          gauges[i].classList.add(pass ? "pass" : "fail", "done");
          gauges[i].querySelector(".gauge-mark").innerHTML = pass ? '<i class="fas fa-check-circle"></i>' : '<i class="fas fa-times-circle"></i>';
          if (mode === "token") chips.forEach(function (c) { if (c.dataset.tok === d.tok) c.classList.add("hot"); });
        }, 1750 + i * 140);
        if (pass) later(function () { outs[i].classList.add("commit"); outs[i].textContent = d.tok; }, 2500 + i * 140);
      });
      later(function () {
        countEl.textContent = n;
        countEl.classList.add("bump");
        setTimeout(function () { countEl.classList.remove("bump"); }, 300);
      }, 2700);
    }
    function cycle() {
      if (!auto) return;
      run();
      autoTimer = setTimeout(function () { mode = mode === "token" ? "global" : "token"; cycle(); }, 5200);
    }
    function stopAuto() { auto = false; clearTimeout(autoTimer); }
    $$(".seg-btn", root).forEach(function (b) {
      b.addEventListener("click", function () { stopAuto(); mode = b.dataset.mode; run(); });
    });
    $("#demo-replay").addEventListener("click", function () { stopAuto(); run(); });
    setThresholds();
    onVisible(root, function () { mode = "global"; cycle(); });
  })();

  /* ---------------- decoding path race (paper Fig. 7) ---------------- */
  (function race() {
    var root = $("#race");
    if (!root) return;
    function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push([i, 0]); return r; }
    // [position, lowConfidence] committed at each step, read from Fig. 7 of the paper.
    var FIXED = [
      [[0, 1]], [[2, 1]], [[1, 0]], [[9, 1]],
      range(3, 8).concat([[10, 0], [11, 0]], range(13, 15)),
      [[12, 0], [16, 0]], [[17, 0]], [[18, 1]], range(19, 21),
      [[23, 1]], [[22, 1]], [[27, 1]], [[28, 1]], [[29, 0], [30, 0]],
      [[31, 1]], [[25, 1]], [[24, 1]], [[26, 1]]
    ];
    var TC = [
      [[0, 1]], [[2, 1]],
      [[1, 0]].concat(range(3, 12), [[14, 0], [15, 0]]),
      [[13, 0]].concat(range(16, 19), [[23, 0]]),
      range(20, 22), [[30, 0]], [[25, 0]],
      [[24, 0]].concat(range(26, 29), [[31, 0]])
    ];
    var ROWS = FIXED.length, COLS = 32;
    function buildGrid(node) {
      var cells = [];
      for (var r = 0; r < ROWS; r++) {
        cells.push([]);
        for (var c = 0; c < COLS; c++) { var d = el("div", "cell"); node.appendChild(d); cells[r].push(d); }
      }
      return cells;
    }
    var gF = buildGrid($("#grid-fixed")), gT = buildGrid($("#grid-tc"));
    var cF = $("#race-fixed"), cT = $("#race-tc"), done = $("#race-done");
    var timer = null, STEP = REDUCED ? 0 : 420;

    function paintRow(grid, steps, s, cls) {
      if (s > 0 && s - 1 < ROWS) grid[s - 1].forEach(function (c) { c.classList.remove("row-active"); });
      if (s >= steps.length) return false;
      grid[s].forEach(function (c) { c.classList.add("row-active"); });
      steps[s].forEach(function (p) {
        var c = grid[s][p[0]];
        c.classList.add("hit", cls);
        if (p[1]) c.classList.add("low");
      });
      return true;
    }
    function play() {
      clearInterval(timer);
      [gF, gT].forEach(function (g) { g.forEach(function (row) { row.forEach(function (c) { c.className = "cell"; }); }); });
      done.classList.remove("show");
      cF.textContent = "0"; cT.textContent = "0";
      var s = 0;
      function tick() {
        var a = paintRow(gF, FIXED, s, "f");
        var b = paintRow(gT, TC, s, "t");
        if (a) cF.textContent = s + 1;
        if (b) cT.textContent = s + 1;
        if (!b && s === TC.length) done.classList.add("show");
        s++;
        if (!a && !b) { clearInterval(timer); return false; }
        return true;
      }
      if (REDUCED) { while (tick()) { /* draw all at once */ } return; }
      timer = setInterval(tick, STEP);
    }
    $("#race-replay").addEventListener("click", play);
    onVisible(root, play, { threshold: 0.4 });
  })();

  /* ---------------- main results scatter (paper Table 1) ---------------- */
  (function results() {
    var svgEl = $("#scatter");
    if (!svgEl) return;
    // [acc, NFE, speedup] for GSM8K, MATH500, HumanEval, Average
    var M = [
      { name: "Standard decoding", short: "Standard", g: "ink", d: [[72.9, 256, 1.00], [32.4, 256, 1.00], [38.4, 256, 1.00], [47.9, 256.0, 1.00]] },
      { name: "WINO", short: "WINO", g: "gray", d: [[71.3, 51.1, 5.01], [30.8, 73.7, 3.47], [35.0, 61.9, 4.14], [45.7, 62.2, 4.12]] },
      { name: "Prophet", short: "Prophet", g: "gray", d: [[74.2, 111.1, 2.30], [28.6, 111.8, 2.29], [34.1, 103.2, 2.48], [45.6, 108.7, 2.36]] },
      { name: "Fixed APD (0.80)", short: "Fixed 0.80", g: "blue", d: [[73.0, 60.6, 4.22], [33.2, 87.8, 2.92], [37.0, 76.5, 3.35], [47.7, 74.9, 3.42]] },
      { name: "Fixed APD (0.90)", short: "Fixed 0.90", g: "blue", d: [[72.9, 77.5, 3.30], [32.4, 106.0, 2.42], [37.8, 100.7, 2.54], [47.7, 94.7, 2.70]] },
      { name: "Dynamic-DLLM", short: "Dynamic-DLLM", g: "gray", d: [[73.0, 76.8, 3.33], [32.0, 105.0, 2.43], [37.2, 97.5, 2.62], [47.4, 93.1, 2.75]] },
      { name: "OSDT", short: "OSDT", g: "gray", d: [[68.6, 40.8, 6.27], [30.2, 61.2, 4.18], [27.4, 61.8, 4.14], [42.1, 54.6, 4.69]] },
      { name: "Learn2PD", short: "Learn2PD", g: "gray", d: [[69.9, 57.8, 4.43], [33.4, 88.4, 2.90], [37.8, 78.8, 3.25], [47.0, 75.0, 3.41]] },
      { name: "TC-APD (0.80)", short: "TC-APD 0.80", g: "coral", d: [[72.3, 53.8, 4.76], [33.2, 80.7, 3.17], [37.6, 62.1, 4.12], [47.7, 65.5, 3.91]] },
      { name: "TC-APD (0.90)", short: "TC-APD 0.90", g: "coral", d: [[72.1, 56.4, 4.54], [33.4, 82.5, 3.10], [38.4, 66.9, 3.83], [48.0, 68.6, 3.73]] }
    ];
    var COLOR = { ink: "#475569", gray: "#a3acb8", blue: "#2f6f9f", coral: "#e5664a" };
    var VW = 640, VH = 430, ML = 50, MR = 18, MT = 26, MB = 48;
    svgEl.setAttribute("viewBox", "0 0 " + VW + " " + VH);
    var gGrid = svg("g", { "class": "grid" }, svgEl);
    var gAxis = svg("g", { "class": "axis" }, svgEl);
    svg("text", { "class": "axis-title", x: ML + (VW - ML - MR) / 2, y: VH - 8, "text-anchor": "middle" }, svgEl).textContent = "Speedup over standard decoding (×, higher is faster)";
    svg("text", { "class": "axis-title", transform: "translate(13," + (MT + (VH - MT - MB) / 2) + ") rotate(-90)", "text-anchor": "middle" }, svgEl).textContent = "Accuracy (%)";
    svg("text", { "class": "better", x: VW - MR, y: MT - 10, "text-anchor": "end" }, svgEl).textContent = "better ↗";
    var gLead = svg("g", {}, svgEl), gPts = svg("g", {}, svgEl), gLbl = svg("g", {}, svgEl);
    var tip = $("#tooltip"), card = svgEl.parentNode;
    var tbody = $("#rank tbody");

    // draw order: grays first, ours last (on top)
    var order = M.map(function (m, i) { return i; }).sort(function (a, b) {
      var rank = { gray: 0, ink: 1, blue: 2, coral: 3 };
      return rank[M[a].g] - rank[M[b].g];
    });
    var pts = [], lbls = [], rows = [], leads = [];
    order.forEach(function (i) {
      var m = M[i];
      var c = svg("circle", { "class": "pt", r: m.g === "coral" ? 8 : 6.5, fill: COLOR[m.g], cx: ML, cy: VH - MB }, gPts);
      pts[i] = c;
      c._x = ML; c._y = VH - MB;
      lbls[i] = svg("text", { "class": "lbl", opacity: 0 }, gLbl);
      lbls[i].textContent = m.short;
      leads[i] = svg("line", { "class": "lead", opacity: 0 }, gLead);
    });
    M.forEach(function (m, i) {
      var tr = el("tr", m.g === "coral" ? "ours" : "");
      tr.innerHTML = '<td><i class="sw round sw-' + m.g + '"></i>' + m.name + '</td><td></td><td></td><td></td>';
      tbody.appendChild(tr); rows[i] = tr;
    });

    var bench = 3, sx, sy;
    function niceStep(range) {
      var raw = range / 5, steps = [0.5, 1, 2, 5, 10];
      for (var i = 0; i < steps.length; i++) if (steps[i] >= raw) return steps[i];
      return 10;
    }
    function scales() {
      var xs = M.map(function (m) { return m.d[bench][2]; }), ys = M.map(function (m) { return m.d[bench][0]; });
      var x0 = 0.5, x1 = Math.ceil(Math.max.apply(null, xs) + 0.4);
      var ymin = Math.min.apply(null, ys), ymax = Math.max.apply(null, ys);
      var st = niceStep(ymax - ymin);
      var y0 = Math.floor((ymin - st * 0.4) / st) * st, y1 = Math.ceil((ymax + st * 0.4) / st) * st;
      sx = function (v) { return ML + (v - x0) / (x1 - x0) * (VW - ML - MR); };
      sy = function (v) { return VH - MB - (v - y0) / (y1 - y0) * (VH - MT - MB); };
      while (gGrid.firstChild) gGrid.removeChild(gGrid.firstChild);
      while (gAxis.firstChild) gAxis.removeChild(gAxis.firstChild);
      for (var x = 1; x <= x1; x++) {
        svg("line", { x1: sx(x), x2: sx(x), y1: MT, y2: VH - MB }, gGrid);
        svg("text", { x: sx(x), y: VH - MB + 18, "text-anchor": "middle" }, gAxis).textContent = "×" + x;
      }
      for (var y = y0; y <= y1 + 1e-9; y += st) {
        svg("line", { x1: ML, x2: VW - MR, y1: sy(y), y2: sy(y) }, gGrid);
        svg("text", { x: ML - 8, y: sy(y) + 4, "text-anchor": "end" }, gAxis).textContent = (st < 1 ? y.toFixed(1) : y.toFixed(0));
      }
    }
    function placeLabels() {
      var boxes = [];
      M.forEach(function (m, i) { boxes.push({ x: pts[i]._x - 8, y: pts[i]._y - 8, w: 16, h: 16 }); });
      function hit(b) {
        if (b.x < ML || b.x + b.w > VW - MR + 4 || b.y < MT - 14 || b.y + b.h > VH - MB) return true;
        return boxes.some(function (o) { return b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y; });
      }
      // label ours first so they always get a spot
      var pri = order.slice().reverse();
      pri.forEach(function (i) {
        var x = pts[i]._x, y = pts[i]._y, w = M[i].short.length * 6.7, h = 14;
        var cands = [];
        [10, 18, 28].forEach(function (dd) {
          cands.push([x + dd, y - h / 2], [x - dd - w, y - h / 2], [x - w / 2, y - dd - h], [x - w / 2, y + dd],
                     [x + dd - 2, y - dd - h + 4], [x + dd - 2, y + dd - 4], [x - dd + 2 - w, y - dd - h + 4], [x - dd + 2 - w, y + dd - 4]);
        });
        function owned(b) {
          // the label must sit closer to its own point than to any other point
          function dist(px, py) {
            var dx = Math.max(b.x - px, 0, px - (b.x + b.w)), dy = Math.max(b.y - py, 0, py - (b.y + b.h));
            return Math.sqrt(dx * dx + dy * dy);
          }
          var mine = dist(x, y);
          return M.every(function (m, j) { return j === i || dist(pts[j]._x, pts[j]._y) > mine + 4; });
        }
        var spot = null, lead = false;
        for (var k = 0; k < cands.length && !spot; k++) {
          var b = { x: cands[k][0], y: cands[k][1], w: w, h: h };
          if (!hit(b) && owned(b)) spot = b;
        }
        if (!spot) {
          // farther out, joined to the point by a leader line
          for (var dd = 34; dd <= 70 && !spot; dd += 12) {
            var far = [[x + dd, y - dd - h], [x - dd - w, y - dd - h], [x + dd, y + dd], [x - dd - w, y + dd]];
            for (var q = 0; q < far.length && !spot; q++) {
              var fb = { x: far[q][0], y: far[q][1], w: w, h: h };
              if (!hit(fb)) { spot = fb; lead = true; }
            }
          }
        }
        var t = lbls[i], ln = leads[i];
        if (spot) {
          boxes.push(spot);
          t.setAttribute("x", spot.x); t.setAttribute("y", spot.y + 11);
          t.setAttribute("opacity", 1);
          if (lead) {
            var lx = Math.min(Math.max(x, spot.x), spot.x + spot.w), ly = Math.min(Math.max(y, spot.y), spot.y + spot.h);
            ln.setAttribute("x1", x); ln.setAttribute("y1", y); ln.setAttribute("x2", lx); ln.setAttribute("y2", ly);
            ln.setAttribute("opacity", 1);
          } else ln.setAttribute("opacity", 0);
        } else {
          t.setAttribute("opacity", 0); ln.setAttribute("opacity", 0);
        }
      });
    }
    var anim = null;
    function update(animate) {
      scales();
      M.forEach(function (m, i) {
        var d = m.d[bench], tds = rows[i].children;
        tds[1].textContent = d[0].toFixed(1);
        tds[2].textContent = d[1].toFixed(1);
        tds[3].textContent = "×" + d[2].toFixed(2);
      });
      lbls.forEach(function (t) { t.setAttribute("opacity", 0); });
      leads.forEach(function (l) { l.setAttribute("opacity", 0); });
      var from = pts.map(function (p) { return [p._x, p._y]; });
      var to = M.map(function (m) { return [sx(m.d[bench][2]), sy(m.d[bench][0])]; });
      cancelAnimationFrame(anim);
      var dur = animate && !REDUCED ? 900 : 0, start = null;
      function frame(ts) {
        if (start === null) start = ts;
        var p = dur ? Math.min(1, (ts - start) / dur) : 1, e = 1 - Math.pow(1 - p, 3);
        pts.forEach(function (c, i) {
          var stagger = dur ? Math.min(1, Math.max(0, (p * 1.3 - i * 0.03))) : 1;
          var ee = 1 - Math.pow(1 - stagger, 3);
          c._x = from[i][0] + (to[i][0] - from[i][0]) * ee;
          c._y = from[i][1] + (to[i][1] - from[i][1]) * ee;
          c.setAttribute("cx", c._x); c.setAttribute("cy", c._y);
        });
        if (p < 1 || e < 1) anim = requestAnimationFrame(frame);
        else placeLabels();
      }
      anim = requestAnimationFrame(frame);
    }
    function focus(i) {
      pts.forEach(function (c, j) { c.classList.toggle("dim", i != null && j !== i); });
      lbls.forEach(function (t, j) { t.classList.toggle("dim", i != null && j !== i); });
      rows.forEach(function (r, j) { r.classList.toggle("hover", j === i); });
      if (i == null) { tip.style.opacity = 0; return; }
      var d = M[i].d[bench], c = pts[i];
      var rect = svgEl.getBoundingClientRect(), crect = card.getBoundingClientRect();
      var k = rect.width / VW;
      tip.innerHTML = "<b>" + M[i].name + "</b>Acc " + d[0].toFixed(1) + " · NFE " + d[1].toFixed(1) + " · ×" + d[2].toFixed(2);
      tip.style.left = (rect.left - crect.left + c._x * k) + "px";
      tip.style.top = (rect.top - crect.top + c._y * k) + "px";
      tip.style.opacity = 1;
    }
    pts.forEach(function (c, i) {
      c.addEventListener("mouseenter", function () { c.setAttribute("r", 10); focus(i); });
      c.addEventListener("mouseleave", function () { c.setAttribute("r", M[i].g === "coral" ? 8 : 6.5); focus(null); });
    });
    rows.forEach(function (r, i) {
      r.addEventListener("mouseenter", function () { focus(i); });
      r.addEventListener("mouseleave", function () { focus(null); });
    });
    $$("#bench-tabs .tab").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("#bench-tabs .tab").forEach(function (x) { x.classList.toggle("active", x === b); });
        bench = parseInt(b.dataset.b, 10);
        update(true);
      });
    });
    scales();
    M.forEach(function (m, i) { pts[i]._x = sx(1); pts[i]._y = VH - MB; });
    update(false);
    // start from the baseline, then fly in when visible
    pts.forEach(function (c) { c._y = VH - MB; c._x = sx(1); c.setAttribute("cx", c._x); c.setAttribute("cy", c._y); });
    lbls.forEach(function (t) { t.setAttribute("opacity", 0); });
    onVisible(svgEl, function () { update(true); }, { threshold: 0.3 });
  })();

  /* ---------------- generalization cards ---------------- */
  (function gen() {
    var root = $("#gen");
    if (!root) return;
    var G = [
      { name: "IFEval", task: "instruction following", fixed: 137.46, tc: 124.62, q: ["Prompt acc.", 57.49, 57.49, 57.86] },
      { name: "ARC-Challenge", task: "multiple-choice reasoning", fixed: 13.57, tc: 10.12, q: ["Acc.", 84.64, 84.64, 84.56] },
      { name: "XSum", task: "summarization", fixed: 46.75, tc: 35.81, q: ["ROUGE-1", 29.95, 29.93, 29.88] },
      { name: "MGSM-zh", task: "Chinese math", fixed: 82.43, tc: 73.63, q: ["EM", 67.20, 67.60, 68.00] }
    ];
    var cards = [];
    G.forEach(function (g, idx) {
      var red = (g.fixed - g.tc) / g.fixed * 100;
      var c = el("div", "gcard reveal");
      c.style.transitionDelay = (idx * 0.1) + "s";
      function bar(label, v, color) {
        return '<div class="gbar"><div class="gbar-top"><span>' + label + '</span><span>' + v.toFixed(1) + '</span></div>' +
          '<div class="gbar-track"><div class="gbar-fill" data-w="' + (v / 256 * 100) + '" style="background:' + color + '"></div></div></div>';
      }
      c.innerHTML = '<h3>' + g.name + '</h3><div class="task">' + g.task + '</div>' +
        bar("Standard", 256, "#475569") + bar("Fixed APD", g.fixed, "#2f6f9f") + bar("TC-APD", g.tc, "#e5664a") +
        '<div class="gbadge">−<span class="gcount" data-to="' + red.toFixed(1) + '">0</span>%<small>NFE vs. Fixed APD</small></div>' +
        '<div class="gq">' + g.q[0] + ': ' + g.q[1].toFixed(2) + ' · ' + g.q[2].toFixed(2) + ' · <b>' + g.q[3].toFixed(2) + '</b></div>';
      root.appendChild(c); cards.push(c);
    });
    // reveal these freshly-created cards too
    if ("IntersectionObserver" in window && !REDUCED) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
      }, { threshold: 0.12 });
      cards.forEach(function (c) { io.observe(c); });
    } else cards.forEach(function (c) { c.classList.add("in"); });
    onVisible(root, function () {
      setTimeout(function () {
        $$(".gbar-fill", root).forEach(function (f) { f.style.width = f.dataset.w + "%"; });
        $$(".gcount", root).forEach(function (n, i) { n.dataset.dec = "1"; countUp(n, 300 + i * 100); });
      }, REDUCED ? 0 : 250);
    }, { threshold: 0.3 });
  })();

  /* ---------------- BibTeX copy ---------------- */
  var copyBtn = $("#copy-bib");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    var text = $("#bibtex-code").textContent, label = copyBtn.querySelector("span");
    function ok() { label.textContent = "Copied!"; setTimeout(function () { label.textContent = "Copy"; }, 1800); }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, ok);
    else {
      var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta);
      ta.select(); try { document.execCommand("copy"); } catch (e) { /* ignore */ }
      document.body.removeChild(ta); ok();
    }
  });
})();
