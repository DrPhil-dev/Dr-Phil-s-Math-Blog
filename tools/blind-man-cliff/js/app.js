(function () {
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);

  const scene = $("cliffScene");
  const trace = $("walkTrace");
  const chart = $("fracChart");
  const sceneStatus = $("sceneStatus");
  const stepCount = $("stepCount");
  const walkBtn = $("walkBtn");
  const stepBtn = $("stepBtn");
  const resetWalkBtn = $("resetWalkBtn");
  const pSelect = $("pSelect");
  const startPos = $("startPos");
  const startLiveVal = $("startLiveVal");
  const batchSize = $("batchSize");
  const batchLiveVal = $("batchLiveVal");
  const runBatchBtn = $("runBatchBtn");
  const resetBtn = $("resetBtn");
  const chartCount = $("chartCount");
  const outWalkers = $("outWalkers");
  const outFell = $("outFell");
  const outShare = $("outShare");
  const outTheory = $("outTheory");

  // ---------- geometry ----------
  const EDGE_X = 60;
  const STEP_X = 44;
  const GROUND_Y = 120;
  const MAX_POS = 12; // furthest position drawn
  const posX = (k) => EDGE_X + k * STEP_X;

  // ---------- rules ----------
  function pToward() {
    const [a, b] = pSelect.value.split("/").map(Number);
    return a / b;
  }
  function startK() {
    return Number(startPos.value);
  }
  function theory(p, k) {
    const q = 1 - p;
    return p < q ? Math.pow(p / q, k) : 1;
  }
  function fmt(x) {
    return x.toFixed(4);
  }

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------- the scene ----------
  let manGroup = null;

  function drawScene() {
    scene.innerHTML = "";
    el("rect", { x: 0, y: GROUND_Y, width: EDGE_X, height: 50, class: "edge-fill" }, scene);
    el("path", { d: `M${EDGE_X} ${GROUND_Y} H640 V${GROUND_Y + 22} H${EDGE_X + 10} L${EDGE_X + 4} ${GROUND_Y + 50} H${EDGE_X} Z`, class: "ground" }, scene);
    el("line", { x1: EDGE_X, y1: GROUND_Y, x2: EDGE_X, y2: 170, class: "edge-line" }, scene);
    const edgeLabel = el("text", { x: EDGE_X - 6, y: GROUND_Y - 8, class: "tick-label", "text-anchor": "end" }, scene);
    edgeLabel.textContent = "edge";
    for (let k = 1; k <= MAX_POS; k++) {
      el("circle", { cx: posX(k), cy: GROUND_Y, r: 2.6, class: "tick-dot" }, scene);
      const t = el("text", { x: posX(k), y: GROUND_Y + 16, class: "tick-label" }, scene);
      t.textContent = k;
    }
    manGroup = el("g", {}, scene);
    el("circle", { cx: 0, cy: -48, r: 7, class: "man-stroke" }, manGroup);
    el("path", { d: "M0 -41 V-18 M0 -18 L-7 0 M0 -18 L7 0 M0 -35 L-9 -25 M0 -35 L8 -26", class: "man-stroke" }, manGroup);
    el("path", { d: "M8 -26 L-13 0", class: "man-cane" }, manGroup);
    placeMan(walk.pos, 0);
  }

  function placeMan(pos, drop) {
    if (!manGroup) return;
    const x = pos <= 0 ? posX(0) - 14 : posX(pos);
    manGroup.setAttribute("transform", `translate(${x}, ${GROUND_Y + drop})`);
    manGroup.style.opacity = drop > 60 ? Math.max(0, 1 - (drop - 60) / 40) : 1;
  }

  // ---------- a single walk ----------
  const walk = { pos: 1, path: [1], done: false, timer: null };

  function resetWalk() {
    stopWalk();
    walk.pos = startK();
    walk.path = [walk.pos];
    walk.done = false;
    placeMan(walk.pos, 0);
    drawTrace();
    stepCount.textContent = "0 steps";
    sceneStatus.innerHTML = `He starts <strong>${walk.pos}</strong> step${walk.pos > 1 ? "s" : ""} from the edge. Press <strong>Walk</strong> to send him off.`;
    walkBtn.textContent = "Walk";
  }

  function oneStep() {
    if (walk.done) return;
    walk.pos += Math.random() < pToward() ? -1 : 1;
    walk.path.push(walk.pos);
    const n = walk.path.length - 1;
    stepCount.textContent = n + (n === 1 ? " step" : " steps");
    drawTrace();
    if (walk.pos === 0) {
      walk.done = true;
      stopWalk();
      sceneStatus.innerHTML = `Over the edge after <strong>${n}</strong> step${n === 1 ? "" : "s"}.`;
      animateFall();
      return;
    }
    placeMan(walk.pos, 0);
    if (walk.pos >= MAX_POS) {
      walk.done = true;
      stopWalk();
      const p = pToward();
      const back = theory(p, MAX_POS);
      sceneStatus.innerHTML =
        back < 1
          ? `He is ${MAX_POS} steps out. His chance of ever coming back to the edge is now about <strong>${back < 0.001 ? back.toExponential(1) : back.toFixed(3)}</strong>.`
          : `He is ${MAX_POS} steps out, but with these odds he is still certain to come back to the edge eventually.`;
    } else {
      sceneStatus.innerHTML = `Step ${n}: he is <strong>${walk.pos}</strong> step${walk.pos === 1 ? "" : "s"} from the edge.`;
    }
  }

  function animateFall() {
    const t0 = performance.now();
    function frame(now) {
      const s = (now - t0) / 1000;
      const drop = 400 * s * s;
      placeMan(0, drop);
      if (drop < 110) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function startWalk() {
    if (walk.done) resetWalk();
    if (walk.timer) {
      stopWalk();
      return;
    }
    walkBtn.textContent = "Pause";
    walk.timer = setInterval(oneStep, 230);
  }

  function stopWalk() {
    if (walk.timer) clearInterval(walk.timer);
    walk.timer = null;
    walkBtn.textContent = walk.done ? "Walk again" : "Walk";
  }

  function drawTrace() {
    trace.innerHTML = "";
    el("line", { x1: EDGE_X, y1: 0, x2: EDGE_X, y2: 150, class: "edge-line", opacity: 0.5 }, trace);
    const lbl = el("text", { x: 14, y: 14, class: "tick-label", "text-anchor": "start" }, trace);
    lbl.textContent = "time";
    el("line", { x1: 22, y1: 22, x2: 22, y2: 140, class: "chart-axis" }, trace);
    const n = walk.path.length;
    if (n < 2) return;
    const dy = 136 / Math.max(n - 1, 30);
    let d = "";
    walk.path.forEach((k, i) => {
      d += (i ? "L" : "M") + posX(Math.min(k, MAX_POS)) + " " + (6 + i * dy) + " ";
    });
    el("path", { d, class: "trace-line" + (walk.pos === 0 ? " fell" : "") }, trace);
  }

  // ---------- many walkers ----------
  const stats = { walkers: 0, fell: 0, unfinished: 0, points: [] };
  const STEP_CAP = 100000;

  function simulateOne(p, k) {
    const q = 1 - p;
    // far enough out that the chance of ever returning is below 1e-9
    const safe = p < q ? Math.ceil(Math.log(1e-9) / Math.log(p / q)) + k : Infinity;
    let x = k;
    for (let s = 0; s < STEP_CAP; s++) {
      x += Math.random() < p ? -1 : 1;
      if (x === 0) return "fell";
      if (x >= safe) return "safe";
    }
    return "unfinished";
  }

  function runBatch() {
    const n = Number(batchSize.value);
    const p = pToward();
    const k = startK();
    runBatchBtn.disabled = true;
    let remaining = n;
    function chunk() {
      const m = Math.min(50, remaining);
      for (let i = 0; i < m; i++) {
        const r = simulateOne(p, k);
        stats.walkers++;
        if (r === "fell") stats.fell++;
        if (r === "unfinished") stats.unfinished++;
      }
      remaining -= m;
      stats.points.push([stats.walkers, stats.fell / stats.walkers]);
      if (stats.points.length > 400) stats.points = stats.points.filter((_, i) => i % 2 === 0 || i === stats.points.length - 1);
      updateStats();
      drawChart();
      if (remaining > 0) requestAnimationFrame(chunk);
      else runBatchBtn.disabled = false;
    }
    chunk();
  }

  function resetStats() {
    stats.walkers = 0;
    stats.fell = 0;
    stats.unfinished = 0;
    stats.points = [];
    updateStats();
    drawChart();
  }

  function updateStats() {
    outWalkers.textContent = stats.walkers.toLocaleString("en-AU");
    outFell.textContent =
      stats.fell.toLocaleString("en-AU") + (stats.unfinished ? ` (${stats.unfinished} unfinished)` : "");
    outShare.textContent = stats.walkers ? fmt(stats.fell / stats.walkers) : "n/a";
    outTheory.textContent = fmt(theory(pToward(), startK()));
    chartCount.textContent = stats.walkers.toLocaleString("en-AU") + (stats.walkers === 1 ? " walker" : " walkers");
  }

  function drawChart() {
    chart.innerHTML = "";
    const L = 46, R = 620, T = 14, B = 190;
    const yOf = (v) => B - (B - T) * v;
    [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
      el("line", { x1: L, y1: yOf(v), x2: R, y2: yOf(v), class: "chart-grid" }, chart);
      const t = el("text", { x: L - 8, y: yOf(v) + 3, class: "chart-tick", "text-anchor": "end" }, chart);
      t.textContent = v.toFixed(2);
    });
    el("line", { x1: L, y1: B, x2: R, y2: B, class: "chart-axis" }, chart);
    el("line", { x1: L, y1: T, x2: L, y2: B, class: "chart-axis" }, chart);
    const th = theory(pToward(), startK());
    el("line", { x1: L, y1: yOf(th), x2: R, y2: yOf(th), class: "theory-line" }, chart);
    const tl = el("text", { x: R, y: yOf(th) - 6, class: "theory-label", "text-anchor": "end" }, chart);
    tl.textContent = "theory " + fmt(th);
    if (!stats.points.length) {
      const e = el("text", { x: (L + R) / 2, y: (T + B) / 2 + 30, class: "chart-tick", "text-anchor": "middle" }, chart);
      e.textContent = "Run a batch to send walkers";
      return;
    }
    const maxN = stats.walkers;
    const xOf = (nn) => L + (R - L) * (nn / maxN);
    let d = `M${L} ${yOf(stats.points[0][1])} `;
    stats.points.forEach(([nn, v]) => (d += `L${xOf(nn).toFixed(1)} ${yOf(v).toFixed(1)} `));
    el("path", { d, class: "chart-line", fill: "none" }, chart);
    const xl = el("text", { x: R, y: B + 18, class: "chart-tick", "text-anchor": "end" }, chart);
    xl.textContent = maxN.toLocaleString("en-AU") + " walkers";
  }

  // ---------- wiring ----------
  walkBtn.addEventListener("click", startWalk);
  stepBtn.addEventListener("click", () => {
    if (walk.done) resetWalk();
    stopWalk();
    oneStep();
  });
  resetWalkBtn.addEventListener("click", resetWalk);
  pSelect.addEventListener("change", () => {
    resetWalk();
    resetStats();
  });
  startPos.addEventListener("input", () => {
    startLiveVal.textContent = startPos.value;
    resetWalk();
    resetStats();
  });
  batchSize.addEventListener("input", () => {
    batchLiveVal.textContent = batchSize.value;
  });
  runBatchBtn.addEventListener("click", runBatch);
  resetBtn.addEventListener("click", resetStats);

  // theme toggle, same behaviour as the home page
  const root = document.documentElement;
  const themeToggle = $("themeToggle");
  let theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  function applyTheme() {
    root.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-label", "Switch to " + (theme === "dark" ? "light" : "dark") + " mode");
    themeToggle.innerHTML =
      theme === "dark"
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }
  themeToggle.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    applyTheme();
  });
  applyTheme();

  drawScene();
  resetWalk();
  updateStats();
  drawChart();
})();
