(function () {
  // ---------- integer matrices [a, b, c, d] acting by z -> (az + b)/(cz + d) ----------
  const T = [1, 1, 0, 1], Ti = [1, -1, 0, 1], S = [0, -1, 1, 0], I2 = [1, 0, 0, 1];
  const mm = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3]];
  function act(g, z) {
    const [a, b, c, d] = g;
    const nr = a * z[0] + b, ni = a * z[1], dr = c * z[0] + d, di = c * z[1];
    const den = dr * dr + di * di;
    return [(nr * dr + ni * di) / den, (ni * dr - nr * di) / den];
  }
  // tidy the sign, since g and -g are the same map
  const norm = (g) => (g[2] < 0 || (g[2] === 0 && g[3] < 0) ? g.map((x) => -x) : g);

  // ---------- the fundamental domain F and its copies ----------
  const R3 = Math.sqrt(3) / 2, TOP = 1e4;
  const BOUNDARY = (() => {
    const pts = [];
    for (let i = 0; i <= 50; i++) pts.push([-0.5, TOP * Math.pow(R3 / TOP, i / 50)]);
    for (let i = 1; i < 40; i++) { const t = (2 * Math.PI) / 3 - (i / 40) * (Math.PI / 3); pts.push([Math.cos(t), Math.sin(t)]); }
    for (let i = 0; i <= 50; i++) pts.push([0.5, R3 * Math.pow(TOP / R3, i / 50)]);
    return pts;
  })();
  const sv = (z) => [z[0], -z[1]];
  function tilePath(g) {
    return "M" + BOUNDARY.map((z) => { const w = sv(act(g, z)); return w[0].toFixed(4) + " " + w[1].toFixed(4); }).join("L") + "Z";
  }
  const Z0 = [0, 2]; // a point inside F used to tell tiles apart
  const keyOf = (g) => { const w = act(g, Z0); return Math.round(w[0] * 1e6) + "," + Math.round(w[1] * 1e6); };

  // all copies of F that show up in the picture, found by applying the moves breadth-first
  const X_MIN = -2.2, X_MAX = 2.2, Y_MAX = 2.15;
  const TILES = (() => {
    const out = [], seen = new Set();
    let frontier = [{ g: I2, word: [] }];
    seen.add(keyOf(I2)); out.push(frontier[0]);
    const gens = [["T", T], ["T⁻¹", Ti], ["S", S]];
    while (frontier.length && out.length < 6000) {
      const next = [];
      for (const t of frontier) {
        for (const [name, X] of gens) {
          const g = norm(mm(X, t.g));
          const w = act(g, Z0);
          if (w[0] < X_MIN - 1.2 || w[0] > X_MAX + 1.2 || w[1] < 0.0012) continue;
          const k = keyOf(g);
          if (seen.has(k)) continue;
          seen.add(k);
          const item = { g, word: t.word.concat(name) };
          out.push(item); next.push(item);
        }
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

  let cur = I2, word = [], trail = [], showAll = true, picked = null;

  function draw() {
    layer.innerHTML = "";
    layer.appendChild(el("rect", { x: X_MIN, y: -Y_MAX, width: X_MAX - X_MIN, height: Y_MAX, class: "hp-bg" }));
    if (showAll) {
      TILES.forEach((t, i) => {
        const k = Math.abs(t.g[2]) % 4;
        const p = el("path", { d: tilePath(t.g), class: "tile k" + k, "data-i": i });
        layer.appendChild(p);
      });
    } else {
      // outlines only, so the moves stand out
      TILES.forEach((t) => layer.appendChild(el("path", { d: tilePath(t.g), class: "tile-edge" })));
    }
    trail.forEach((g) => layer.appendChild(el("path", { d: tilePath(g), class: "trail-tile" })));
    layer.appendChild(el("path", { d: tilePath(I2), class: "home-tile" }));
    layer.appendChild(el("path", { d: tilePath(cur), class: "cur-tile" }));
    if (picked) layer.appendChild(el("path", { d: tilePath(picked.g), class: "pick-tile" }));
    const m = sv(act(cur, Z0));
    layer.appendChild(el("circle", { cx: m[0], cy: m[1], r: 0.025, class: "marker" }));
    // axis and labels on top
    layer.appendChild(el("line", { x1: X_MIN, y1: 0, x2: X_MAX, y2: 0, class: "hp-axis" }));
    for (let x = -2; x <= 2; x++) {
      layer.appendChild(el("line", { x1: x, y1: 0, x2: x, y2: 0.03, class: "hp-tick" }));
      layer.appendChild(el("text", { x: x, y: 0.11, class: "hp-tick-label" }, String(x)));
    }
    layer.appendChild(el("text", { x: 0, y: -1.35, class: "hp-tick-label", style: "font-size:0.1px;font-weight:700;fill:var(--color-text)" }, "F"));
    readout();
  }

  const f2 = (x) => (Math.abs(x) < 0.005 ? "0.00" : x.toFixed(2));
  const cstr = (z) => f2(z[0]) + (z[1] < 0 ? " − " : " + ") + f2(Math.abs(z[1])) + "i";
  function showMatrix(g) {
    const n = norm(g);
    $("mA").textContent = n[0]; $("mB").textContent = n[1]; $("mC").textContent = n[2]; $("mD").textContent = n[3];
    $("det").textContent = "ad − bc = " + (n[0] * n[3] - n[1] * n[2]);
  }
  function readout() {
    if (picked) {
      $("wordLabel").textContent = "The tile you picked is reached by";
      $("word").textContent = picked.word.length ? picked.word.join(" then ") : "no moves at all: it is F";
      showMatrix(picked.g);
      $("pointOut").textContent = "It holds the copy of 2i at " + cstr(act(picked.g, Z0));
      return;
    }
    $("wordLabel").textContent = "Your moves so far";
    $("word").textContent = word.length ? word.join(" then ") : "none yet";
    showMatrix(cur);
    $("pointOut").textContent = "The point 2i is now at " + cstr(act(cur, Z0));
  }

  function move(name, X) {
    picked = null;
    trail.push(cur);
    if (trail.length > 40) trail.shift();
    cur = mm(X, cur);
    word.push(name);
    draw();
  }
  $("tBtn").addEventListener("click", () => move("T", T));
  $("tiBtn").addEventListener("click", () => move("T⁻¹", Ti));
  $("sBtn").addEventListener("click", () => move("S", S));
  document.addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest("input, select, textarea")) return;
    if (e.key === "ArrowRight") move("T", T);
    if (e.key === "ArrowLeft") move("T⁻¹", Ti);
    if (e.key === "s" || e.key === "S") move("S", S);
  });
  svg.addEventListener("click", (e) => {
    const p = e.target.closest("[data-i]");
    if (!p) { picked = null; draw(); return; }
    picked = TILES[+p.getAttribute("data-i")];
    draw();
  });
  $("allToggle").addEventListener("change", (e) => { showAll = e.target.checked; picked = null; draw(); });
  $("resetBtn").addEventListener("click", () => { cur = I2; word = []; trail = []; picked = null; draw(); });
  $("themeToggle").addEventListener("click", () => {
    const c = document.documentElement.getAttribute("data-theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", c === "dark" ? "light" : "dark");
  });

  // on a phone, zoom in on the middle of the picture
  const narrow = window.matchMedia("(max-width: 600px)");
  const setView = () => svg.setAttribute("viewBox", narrow.matches ? "-1.3 -1.75 2.6 1.9" : "-2.2 -2.15 4.4 2.3");
  narrow.addEventListener("change", setView);
  setView();

  $("tileCount").textContent = TILES.length.toLocaleString("en-AU");
  draw();
})();
