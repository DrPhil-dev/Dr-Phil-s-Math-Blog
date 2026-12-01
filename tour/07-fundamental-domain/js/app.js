(function () {
  // ---------- integer matrices [a, b, c, d] acting by z -> (az + b)/(cz + d) ----------
  const T = [1, 1, 0, 1], Ti = [1, -1, 0, 1], S = [0, -1, 1, 0], I2 = [1, 0, 0, 1];
  const Tn = (n) => [1, n, 0, 1];
  const mm = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3]];
  const inv = (g) => [g[3], -g[1], -g[2], g[0]];
  const norm = (g) => (g[2] < 0 || (g[2] === 0 && g[3] < 0) ? g.map((x) => -x) : g);
  function act(g, z) {
    const [a, b, c, d] = g;
    const nr = a * z[0] + b, ni = a * z[1], dr = c * z[0] + d, di = c * z[1];
    const den = dr * dr + di * di;
    return [(nr * dr + ni * di) / den, (ni * dr - nr * di) / den];
  }
  const abs = (z) => Math.hypot(z[0], z[1]);

  // ---------- the reduction (Appendix B of the thesis) ----------
  // Repeat: slide into the strip -1/2 < Re z <= 1/2, then flip with S if |z| < 1.
  // Each flip raises the height, since Im(-1/z) = Im z / |z|^2.
  const EPS = 1e-9;
  function reduce(z0) {
    const steps = [];
    let z = z0.slice(), g = I2;
    for (let k = 0; k < 400; k++) {
      const n = Math.ceil(z[0] - 0.5 - EPS);
      if (n !== 0) {
        const onLeftWall = Math.abs(z[0] + 0.5) < EPS && n === -1 && abs(z) >= 1 - EPS;
        const from = z;
        z = [z[0] - n, z[1]];
        g = mm(Tn(-n), g);
        steps.push({ kind: "T", n: -n, from, to: z, wall: onLeftWall });
      }
      if (abs(z) < 1 - EPS) {
        const from = z;
        z = act(S, z);
        g = mm(S, g);
        steps.push({ kind: "S", from, to: z });
      } else break;
    }
    // Step 4: the left half of the arc is glued to the right half by S
    if (Math.abs(abs(z) - 1) < EPS && z[0] < -EPS) {
      const from = z;
      z = [-z[0], z[1]];
      g = mm(S, g);
      steps.push({ kind: "S", from, to: z, arc: true });
    }
    return { steps, g, end: z };
  }

  // ---------- geometry of F and its copies ----------
  const R3 = Math.sqrt(3) / 2, TOP = 1e4;
  const BOUNDARY = (() => {
    const pts = [];
    for (let i = 0; i <= 50; i++) pts.push([-0.5, TOP * Math.pow(R3 / TOP, i / 50)]);
    for (let i = 1; i < 40; i++) { const t = (2 * Math.PI) / 3 - (i / 40) * (Math.PI / 3); pts.push([Math.cos(t), Math.sin(t)]); }
    for (let i = 0; i <= 50; i++) pts.push([0.5, R3 * Math.pow(TOP / R3, i / 50)]);
    return pts;
  })();
  const sv = (z) => [z[0], -z[1]];
  const P = (z) => { const w = sv(z); return w[0].toFixed(4) + " " + w[1].toFixed(4); };
  const tilePath = (g) => "M" + BOUNDARY.map((z) => P(act(g, z))).join("L") + "Z";
  const Z0 = [0, 2];
  const keyOf = (g) => { const w = act(g, Z0); return Math.round(w[0] * 1e6) + "," + Math.round(w[1] * 1e6); };

  const X_MIN = -2.2, X_MAX = 2.2, Y_MAX = 2.15;
  const TILES = (() => {
    const out = [I2], seen = new Set([keyOf(I2)]);
    let frontier = [I2];
    while (frontier.length && out.length < 4000) {
      const next = [];
      for (const t of frontier) for (const X of [T, Ti, S]) {
        const g = norm(mm(X, t)), w = act(g, Z0);
        if (w[0] < X_MIN - 1.2 || w[0] > X_MAX + 1.2 || w[1] < 0.002) continue;
        const k = keyOf(g);
        if (seen.has(k)) continue;
        seen.add(k); out.push(g); next.push(g);
      }
      frontier = next;
    }
    return out;
  })();

  // ---------- drawing ----------
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("stage"), layer = document.getElementById("hpLayer");
  const $ = (id) => document.getElementById(id);
  function el(name, attrs, text) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  const edgesSVG = TILES.map((g) => tilePath(g)).join(" ");

  let start = null, plan = null, done = 0, pos = null, trace = [], marks = [], anim = null, stepMode = false;

  function viewBox() { return svg.getAttribute("viewBox").split(/\s+/).map(Number); }

  function draw() {
    layer.innerHTML = "";
    layer.appendChild(el("rect", { x: X_MIN, y: -Y_MAX, width: X_MAX - X_MIN, height: Y_MAX, class: "hp-bg" }));
    layer.appendChild(el("path", { d: edgesSVG, class: "tile-edge" }));
    if (plan && $("startToggle").checked) layer.appendChild(el("path", { d: tilePath(inv(plan.g)), class: "start-tile" }));
    layer.appendChild(el("path", { d: tilePath(I2), class: "home-fill" }));
    // F's edges: the parts that belong to D drawn solid, the parts glued away drawn dashed
    const arc = (t0, t1) => { let s = ""; for (let i = 0; i <= 40; i++) { const t = t0 + (t1 - t0) * (i / 40); s += (i ? "L" : "M") + P([Math.cos(t), Math.sin(t)]); } return s; };
    layer.appendChild(el("path", { d: "M" + P([0.5, 30]) + "L" + P([0.5, R3]) + arc(Math.PI / 3, Math.PI / 2), class: "edge-in" }));
    layer.appendChild(el("path", { d: "M" + P([-0.5, 30]) + "L" + P([-0.5, R3]) + arc((2 * Math.PI) / 3, Math.PI / 2), class: "edge-out" }));
    // the unit circle, the guide for the flips
    layer.appendChild(el("path", { d: arc(0, Math.PI), class: "unit-guide" }));
    // the special points i, rho and rho^2
    [[[0, 1], "i"], [[0.5, R3], "ρ"], [[-0.5, R3], "ρ²"]].forEach(([z, name]) => {
      const w = sv(z);
      layer.appendChild(el("circle", { cx: w[0], cy: w[1], r: 0.022, class: "fixed-pt" }));
      layer.appendChild(el("text", { x: w[0] + (z[0] > 0 ? 0.06 : z[0] < 0 ? -0.07 : 0.05), y: w[1] - 0.04, class: "fixed-label" }, name));
    });
    // trace of the journey
    if (trace.length > 1) layer.appendChild(el("path", { d: "M" + trace.map(P).join("L"), class: "trace" }));
    marks.forEach((z) => { const w = sv(z); layer.appendChild(el("circle", { cx: w[0], cy: w[1], r: 0.018, class: "step-mark" })); });
    if (start) { const w = sv(start); layer.appendChild(el("circle", { cx: w[0], cy: w[1], r: 0.026, class: "start-pt" })); }
    if (pos) drawWalker(pos);
    layer.appendChild(el("line", { x1: X_MIN, y1: 0, x2: X_MAX, y2: 0, class: "hp-axis" }));
    for (let x = -2; x <= 2; x++) {
      layer.appendChild(el("line", { x1: x, y1: 0, x2: x, y2: 0.03, class: "hp-tick" }));
      layer.appendChild(el("text", { x: x, y: 0.11, class: "hp-tick-label" }, String(x)));
    }
    layer.appendChild(el("text", { x: 0, y: -1.45, class: "hp-tick-label", style: "font-size:0.1px;font-weight:700;fill:var(--color-text)" }, "F"));
  }

  function drawWalker(z) {
    const vb = viewBox(), top = -vb[1]; // highest height in view
    if (z[1] <= top - 0.03) {
      const w = sv(z);
      layer.appendChild(el("circle", { cx: w[0], cy: w[1], r: 0.034, class: "walker" }));
      return;
    }
    // above the picture: an arrow at the top edge says how high it is
    const x = Math.min(Math.max(z[0], vb[0] + 0.25), vb[0] + vb[2] - 0.25), y = vb[1];
    layer.appendChild(el("path", { d: `M${x} ${y + 0.02} L${x - 0.045} ${y + 0.1} L${x + 0.045} ${y + 0.1} Z`, class: "walker" }));
    layer.appendChild(el("text", { x: x, y: y + 0.19, class: "up-label" }, "height " + fmt(z[1])));
  }

  // ---------- readout ----------
  function fmt(v) {
    const a = Math.abs(v);
    if (a >= 1000) return Math.round(v).toLocaleString("en-AU");
    if (a >= 10) return v.toFixed(1);
    if (a >= 0.01 || a === 0) return v.toFixed(3);
    return v.toPrecision(2);
  }
  const f2 = (x) => (Math.abs(x) < 0.0005 ? "0.000" : x.toFixed(3));
  const cstr = (z) => f2(z[0]) + " + " + fmt(z[1]) + "i";
  function stepText(s) {
    if (s.kind === "T") {
      const k = s.n, what = k > 0 ? "right " + k : "left " + -k;
      if (s.wall) return ["Slide right 1: the left wall is glued to the right wall (Step 3)", "T"];
      return [`Slide ${what} into the strip (Step 2)`, k === 1 ? "T" : k === -1 ? "T⁻¹" : "T" + sup(k)];
    }
    if (s.arc) return ["Flip: the left half of the arc is glued to the right half (Step 4)", "S"];
    return [`Flip out of the unit circle: height ${fmt(s.from[1])} → ${fmt(s.to[1])} (Step 1)`, "S"];
  }
  function sup(k) {
    const m = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
    return String(k).split("").map((c) => m[c]).join("");
  }
  function readout() {
    const list = $("steps");
    list.innerHTML = "";
    if (!plan) {
      $("status").textContent = "Tap anywhere in the half-plane to drop a point.";
      ["mA", "mB", "mC", "mD"].forEach((id) => ($(id).textContent = "·"));
      $("check").textContent = "";
      return;
    }
    plan.steps.forEach((s, i) => {
      const [txt, sym] = stepText(s);
      const li = document.createElement("li");
      li.innerHTML = `<span class="sym">${sym}</span> ${txt}`;
      if (i < done) li.className = "done";
      else if (i === done && anim) li.className = "now";
      list.appendChild(li);
    });
    const flips = plan.steps.filter((s) => s.kind === "S").length;
    if (!plan.steps.length) $("status").textContent = `${cstr(start)} is already in F. Nothing to do.`;
    else if (done < plan.steps.length) $("status").textContent = `Folding ${cstr(start)} back into F…`;
    else $("status").textContent = `Home: ${cstr(plan.end)}, after ${plan.steps.length} move${plan.steps.length > 1 ? "s" : ""} (${flips} flip${flips === 1 ? "" : "s"}).`;
    const g = norm(plan.g);
    $("mA").textContent = g[0]; $("mB").textContent = g[1]; $("mC").textContent = g[2]; $("mD").textContent = g[3];
    $("check").textContent = "ad − bc = " + (g[0] * g[3] - g[1] * g[2]);
    $("nextBtn").disabled = !(stepMode && done < plan.steps.length && !anim);
  }

  // ---------- animation ----------
  function pathOf(s) {
    // the point moves along the move itself: a straight slide, or a turn about i
    if (s.kind === "T") return (u) => [s.from[0] + s.n * u, s.from[1]];
    if (s.arc) return (u) => { const t = Math.PI / 2 + (Math.atan2(s.from[1], s.from[0]) - Math.PI / 2) * (1 - 2 * u); return [Math.cos(t), Math.sin(t)]; };
    return (u) => { const t = (Math.PI / 2) * u, c = Math.cos(t), sn = Math.sin(t); return act([c, sn, -sn, c], s.from); };
  }
  function runStep(then) {
    const s = plan.steps[done], f = pathOf(s);
    const dur = s.kind === "T" ? 350 + 150 * Math.min(Math.abs(s.n), 6) : 900;
    const t0 = performance.now();
    anim = true;
    readout();
    function frame(now) {
      if (!anim) return;
      const u = Math.min(1, (now - t0) / dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      pos = f(e);
      // draw the path so far from evenly spaced samples, so it is smooth whatever the frame rate
      const base = trace.length;
      for (let i = 1; i <= 80; i++) trace.push(f((e * i) / 80));
      draw();
      trace.length = base;
      if (u < 1) { requestAnimationFrame(frame); return; }
      for (let i = 1; i <= 120; i++) trace.push(f(i / 120));
      pos = s.to; marks.push(s.to); done++;
      anim = null;
      draw(); readout();
      if (then) setTimeout(then, 250);
    }
    requestAnimationFrame(frame);
  }
  function runAll() {
    if (!plan || done >= plan.steps.length) return;
    runStep(() => { if (!stepMode) runAll(); });
  }

  function drop(z) {
    anim = null;
    start = z; pos = z; trace = [z]; marks = []; done = 0;
    plan = reduce(z);
    draw(); readout();
    if (!stepMode) setTimeout(runAll, 300);
  }

  // ---------- input ----------
  svg.addEventListener("pointerdown", (e) => {
    const p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    const y = -q.y;
    if (y <= 0) return;
    drop([q.x, Math.max(y, 0.0005)]);
  });
  $("example").addEventListener("change", (e) => {
    const v = e.target.value;
    e.target.value = "";
    const ex = {
      half: [0.5, 0.001], twofifths: [0.4, 0.001], third: [1 / 3, 0.001],
      root2: [Math.SQRT2 - 1, 0.001], wall: [-0.5, 1.3],
      arc: [Math.cos((5 * Math.PI) / 9), Math.sin((5 * Math.PI) / 9)], far: [1.7, 0.35],
    }[v];
    if (ex) drop(ex);
  });
  $("stepToggle").addEventListener("change", (e) => { stepMode = e.target.checked; readout(); if (!stepMode) runAll(); });
  $("nextBtn").addEventListener("click", () => { if (plan && !anim && done < plan.steps.length) runStep(readout); });
  $("startToggle").addEventListener("change", draw);
  $("resetBtn").addEventListener("click", () => { anim = null; start = plan = pos = null; trace = []; marks = []; done = 0; draw(); readout(); });
  $("themeToggle").addEventListener("click", () => {
    const c = document.documentElement.getAttribute("data-theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", c === "dark" ? "light" : "dark");
  });

  const narrow = window.matchMedia("(max-width: 600px)");
  const setView = () => { svg.setAttribute("viewBox", narrow.matches ? "-1.3 -1.75 2.6 1.9" : "-2.2 -2.15 4.4 2.3"); draw(); };
  narrow.addEventListener("change", setView);

  // exposed for testing
  window.__fd = { reduce, act, norm };
  setView();
  readout();
})();
