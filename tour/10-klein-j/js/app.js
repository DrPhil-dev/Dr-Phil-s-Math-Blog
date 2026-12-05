(function () {
  // ---------- complex numbers as [re, im] ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const sc = (a, s) => [a[0] * s, a[1] * s];
  const cexp = (a) => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; };
  const cabs = (a) => Math.hypot(a[0], a[1]);
  const PI = Math.PI, R3 = Math.sqrt(3) / 2;

  // ---------- fold tau into the keyhole (Lesson 7) ----------
  function reduce(t) {
    for (let k = 0; k < 300; k++) {
      const n = Math.round(t[0]);
      if (n) t = [t[0] - n, t[1]];
      const r2 = t[0] * t[0] + t[1] * t[1];
      if (r2 < 1 - 1e-12) t = [-t[0] / r2, t[1] / r2]; else break;
    }
    return t;
  }
  // into the half-open set D of the thesis: the right wall and right half of the arc belong, the left ones do not
  function toD(t) {
    t = reduce(t);
    if (Math.abs(t[0] + 0.5) < 1e-9) t = [t[0] + 1, t[1]];
    if (Math.abs(cabs(t) - 1) < 1e-9 && t[0] < -1e-12) t = [-t[0], t[1]];
    return t;
  }

  // ---------- Klein's J = g2^3 / Delta (thesis Definition 5.4.1) ----------
  // With E4 = g2/(4 pi^4/3) and Delta = (2 pi)^12 q prod(1 - q^n)^24, J = E4^3 / (1728 q prod(1 - q^n)^24).
  // J is unchanged by the modular group (Theorem 5.4.3), so it is computed at the folded point.
  const NS = 12, S3 = [0];
  for (let n = 1; n <= NS; n++) { let a = 0; for (let d = 1; d <= n; d++) if (n % d === 0) a += d ** 3; S3.push(a); }
  function Jf(tau) {
    const t = reduce(tau), q = cexp([-2 * PI * t[1], 2 * PI * t[0]]);
    let e4 = [1, 0], pr = [1, 0], qn = [1, 0];
    for (let n = 1; n <= NS; n++) {
      qn = mul(qn, q);
      e4 = add(e4, sc(qn, 240 * S3[n]));
      const f = [1 - qn[0], -qn[1]];
      const f2 = mul(f, f), f4 = mul(f2, f2), f8 = mul(f4, f4), f16 = mul(f8, f8);
      pr = mul(pr, mul(f16, f8));
    }
    const e43 = mul(mul(e4, e4), e4);
    return div(e43, sc(mul(q, pr), 1728));
  }

  // ---------- solve J(tau) = c with tau in the keyhole (Theorem 5.3.3: one solution) ----------
  function solve(c) {
    const seeds = [];
    for (const y of [0.9, 1.05, 1.3, 1.7, 2.3, 3.2]) for (const x of [-0.45, -0.25, 0, 0.25, 0.45]) seeds.push([x, Math.max(y, Math.sqrt(1 - x * x) + 0.02)]);
    let best = null;
    for (const s of seeds) {
      let t = s;
      for (let it = 0; it < 100; it++) {
        const h = 1e-6 * Math.max(1, t[1]);
        const f = sub(Jf(t), c);
        const d = sc(sub(Jf(add(t, [h, 0])), Jf(sub(t, [h, 0]))), 1 / (2 * h));
        let st = div(f, d);
        if (!isFinite(st[0]) || !isFinite(st[1])) break;
        const m = cabs(st); if (m > 0.3) st = sc(st, 0.3 / m);
        t = sub(t, st);
        if (t[1] <= 0.05) t = [t[0], 0.05];
        t = reduce(t);
        if (m < 1e-13) break;
      }
      const err = cabs(sub(Jf(t), c)) / Math.max(1, cabs(c));
      if (!best || err < best.err) best = { t: toD(t), err };
      if (best.err < 1e-10) break;
    }
    return best;
  }

  // ---------- the tiles of the modular group (Lesson 6) ----------
  const mm = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3]];
  const norm = (g) => (g[2] < 0 || (g[2] === 0 && g[3] < 0) ? g.map((x) => -x) : g);
  function act(g, z) { return div(add(sc(z, g[0]), [g[1], 0]), add(sc(z, g[2]), [g[3], 0])); }
  const T = [1, 1, 0, 1], Ti = [1, -1, 0, 1], S = [0, -1, 1, 0];
  const keyOf = (g) => { const w = act(g, [0, 2]); return Math.round(w[0] * 1e6) + "," + Math.round(w[1] * 1e6); };
  const TILES = (() => {
    const I = [1, 0, 0, 1], out = [I], seen = new Set([keyOf(I)]);
    let fr = [I];
    while (fr.length && out.length < 5000) {
      const nx = [];
      for (const t of fr) for (const X of [T, Ti, S]) {
        const g = norm(mm(X, t)), w = act(g, [0, 2]);
        if (w[0] < -3 || w[0] > 3 || w[1] < 0.0015) continue;
        const k = keyOf(g); if (seen.has(k)) continue;
        seen.add(k); out.push(g); nx.push(g);
      }
      fr = nx;
    }
    return out;
  })();
  const BOUND = (() => {
    const p = [], TOP = 1e4;
    for (let i = 0; i <= 40; i++) p.push([-0.5, TOP * Math.pow(R3 / TOP, i / 40)]);
    for (let i = 1; i < 30; i++) { const t = (2 * PI) / 3 - (i / 30) * (PI / 3); p.push([Math.cos(t), Math.sin(t)]); }
    for (let i = 0; i <= 40; i++) p.push([0.5, R3 * Math.pow(TOP / R3, i / 40)]);
    return p;
  })();
  const PP = (z) => z[0].toFixed(4) + " " + (-z[1]).toFixed(4);
  const EDGES = TILES.filter((g) => g[2] !== 0 || g[1] === 0 || Math.abs(g[1]) < 4).map((g) => "M" + BOUND.map((z) => PP(act(g, z))).join("L")).join(" ");

  // ---------- state ----------
  let home = toD([0.3, 1.25]), tapped = home.slice(), cval = Jf(home);
  const $ = (id) => document.getElementById(id);

  // ---------- the picture of J ----------
  const canvas = $("cv"), ctx = canvas.getContext("2d"), svg = $("ov");
  let VB = [-1.5, -2, 3, 2];
  function colour(f, out, k) {
    const r = cabs(f);
    if (!isFinite(r)) { out[k] = out[k + 1] = out[k + 2] = 255; out[k + 3] = 255; return; }
    const hue = (Math.atan2(f[1], f[0]) / (2 * PI) + 1) % 1;
    const lg = Math.log10(r + 1e-300);
    const light = 1 / (1 + Math.exp(-lg / 0.9));
    const band = lg * 2 - Math.floor(lg * 2);
    const l = (0.05 + 0.9 * light) * (0.85 + 0.15 * band);
    const q = l < 0.5 ? l * 2 : 1, p = 2 * l - q;
    const ch = (tt) => { tt = (tt + 1) % 1; if (tt < 1 / 6) return p + (q - p) * 6 * tt; if (tt < 0.5) return q; if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6; return p; };
    out[k] = 255 * ch(hue + 1 / 3); out[k + 1] = 255 * ch(hue); out[k + 2] = 255 * ch(hue - 1 / 3); out[k + 3] = 255;
  }
  function render() {
    const rect = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.max(2, Math.round(rect.width * dpr)), H = Math.max(2, Math.round(rect.height * dpr));
    canvas.width = W; canvas.height = H;
    const img = ctx.createImageData(W, H), d = img.data, sx = VB[2] / W, sy = VB[3] / H;
    for (let y = 0; y < H; y++) {
      const im = -(VB[1] + (y + 0.5) * sy);
      for (let x = 0; x < W; x++) {
        const k = (y * W + x) * 4;
        if (im < 0.01) { d[k] = d[k + 1] = d[k + 2] = 40; d[k + 3] = 255; continue; }
        colour(Jf([VB[0] + (x + 0.5) * sx, im]), d, k);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const NSV = "http://www.w3.org/2000/svg";
  function el(name, attrs, text) {
    const e = document.createElementNS(NSV, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function overlay() {
    svg.innerHTML = "";
    if ($("tileToggle").checked) svg.appendChild(el("path", { d: EDGES, class: "tile-edge-j" }));
    let p = `M-0.5 -3 L-0.5 ${-R3}`;
    for (let i = 1; i <= 30; i++) { const t = (2 * PI) / 3 - (i / 30) * (PI / 3); p += ` L${Math.cos(t).toFixed(4)} ${(-Math.sin(t)).toFixed(4)}`; }
    svg.appendChild(el("path", { d: p + " L0.5 -3", class: "fd-edge" }));
    // every copy of the chosen shape: one in each tile
    let n = 0;
    if ($("copyToggle").checked) for (const g of TILES) {
      const w = act(g, home);
      if (w[0] < VB[0] || w[0] > VB[0] + VB[2] || w[1] > -VB[1] || w[1] < 0.006) continue;
      if (g[0] === 1 && g[1] === 0 && g[2] === 0) continue;
      svg.appendChild(el("circle", { cx: w[0], cy: -w[1], r: Math.max(0.0025, Math.min(0.03, 0.03 * w[1])), class: "copy" }));
      n++;
    }
    svg.appendChild(el("circle", { cx: home[0], cy: -home[1], r: 0.045, class: "home-pt" }));
    svg.appendChild(el("text", { x: home[0] + 0.06, y: -home[1] - 0.05, class: "tau-lab" }, "τ"));
    [[0, 1, "i"], [0.5, R3, "ρ"], [-0.5, R3, "ρ²"]].forEach(([x, y, s]) => svg.appendChild(el("text", { x: x + (x > 0 ? 0.06 : x < 0 ? -0.06 : 0.045), y: -y + 0.08, class: "ax-lab" }, s)));
    for (let x = -1; x <= 1; x++) svg.appendChild(el("text", { x, y: -0.03, class: "ax-lab" }, String(x).replace("-", "−")));
  }

  // ---------- the value plane: where J(tau) lands ----------
  const VS = 0.55; // display scale: |J| up to about 4 fits
  function valuePlane() {
    const m = $("valMini"); m.innerHTML = "";
    m.setAttribute("viewBox", "-2.2 -2.2 4.4 4.4");
    for (let k = -4; k <= 4; k++) {
      m.appendChild(el("line", { x1: k * VS, y1: -2.2, x2: k * VS, y2: 2.2, class: "vgrid" }));
      m.appendChild(el("line", { x1: -2.2, y1: k * VS, x2: 2.2, y2: k * VS, class: "vgrid" }));
    }
    m.appendChild(el("line", { x1: -2.2, y1: 0, x2: 2.2, y2: 0, class: "vax" }));
    m.appendChild(el("line", { x1: 0, y1: -2.2, x2: 0, y2: 2.2, class: "vax" }));
    [[0, "0 = J(ρ)", -0.95], [1, "1 = J(i)", 0.12]].forEach(([v, s, dx]) => {
      m.appendChild(el("circle", { cx: v * VS, cy: 0, r: 0.07, class: "vmark" }));
      m.appendChild(el("text", { x: v * VS + dx, y: 0.36, class: "vlab" }, s));
    });
    let x = cval[0] * VS, y = -cval[1] * VS, out = false;
    const r = Math.hypot(x, y);
    if (r > 2.05) { x *= 2.05 / r; y *= 2.05 / r; out = true; }
    m.appendChild(el("circle", { cx: x, cy: y, r: out ? 0.1 : 0.13, class: "vpt", "data-v": "1" }));
    if (out) m.appendChild(el("text", { x: Math.max(-2.1, Math.min(0.4, x - 0.6)), y: y + (y < 0 ? 0.4 : -0.25), class: "vlab" }, "off the edge"));
  }

  // ---------- readout ----------
  function num(z) {
    const f = (x) => {
      const a = Math.abs(x);
      if (a < 5e-5 * Math.max(1, cabs(z))) return "0";
      if (a >= 1e5) { const e = Math.floor(Math.log10(a)); return (x / 10 ** e).toFixed(2) + "×10" + sup(e); }
      return x.toPrecision(4).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
    };
    const re = f(z[0]).replace("-", "−"), im0 = f(Math.abs(z[1])), im = im0 === "1" ? "" : im0;
    if (im0 === "0") return re;
    if (re === "0") return (z[1] < 0 ? "−" : "") + im + "i";
    return re + (z[1] < 0 ? " − " : " + ") + im + "i";
  }
  function sup(e) { const m = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" }; return String(e).split("").map((c) => m[c]).join(""); }
  function readout() {
    const moved = cabs(sub(tapped, home)) > 1e-6;
    $("ro").innerHTML =
      (moved ? `You chose τ = ${num(tapped)}, which folds to<br>` : "") +
      `τ = ${num(home)} in the keyhole<br>` +
      `J(τ) = ${num(cval)}<br>` +
      `12³J(τ) = ${num(sc(cval, 1728))}<br>` +
      `<span style="color:var(--color-text-muted)">Every white dot is a copy of τ, and J takes the same value at all of them.</span>`;
    let note = "";
    if (cabs(home.map((v, i) => v - [0.5, R3][i])) < 2e-3) note = "τ = ρ: J = 0 here, and J has a triple zero (the colours go round three times).";
    else if (cabs(sub(home, [0, 1])) < 2e-3) note = "τ = i: J = 1 here, and J − 1 has a double zero.";
    $("note").textContent = note;
  }
  function refresh() { overlay(); valuePlane(); readout(); }

  // ---------- input ----------
  let drag = null;
  const worldOf = (s, e) => { const p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(s.getScreenCTM().inverse()); };
  function chooseTau(z) {
    tapped = [Math.max(VB[0], Math.min(VB[0] + VB[2], z[0])), Math.max(0.03, Math.min(-VB[1], z[1]))];
    home = toD(tapped); cval = Jf(home); refresh();
  }
  function chooseValue(c) {
    cval = c; const s = solve(c); home = s.t; tapped = home.slice(); refresh();
  }
  svg.addEventListener("pointerdown", (e) => { drag = "tau"; svg.setPointerCapture(e.pointerId); const q = worldOf(svg, e); chooseTau([q.x, -q.y]); e.preventDefault(); });
  svg.addEventListener("pointermove", (e) => { if (drag === "tau") { const q = worldOf(svg, e); chooseTau([q.x, -q.y]); } });
  const vm = $("valMini");
  vm.addEventListener("pointerdown", (e) => { drag = "val"; vm.setPointerCapture(e.pointerId); const q = worldOf(vm, e); chooseValue([q.x / VS, -q.y / VS]); e.preventDefault(); });
  vm.addEventListener("pointermove", (e) => { if (drag === "val") { const q = worldOf(vm, e); chooseValue([q.x / VS, -q.y / VS]); } });
  [svg, vm].forEach((s) => { s.addEventListener("pointerup", () => (drag = null)); s.addEventListener("pointercancel", () => (drag = null)); });
  ["tileToggle", "copyToggle"].forEach((id) => $(id).addEventListener("change", overlay));
  document.querySelectorAll("[data-j]").forEach((b) => b.addEventListener("click", () => { const [x, y] = b.dataset.j.split(",").map(Number); chooseValue([x, y]); }));
  $("resetBtn").addEventListener("click", () => chooseTau([0.3, 1.25]));
  $("themeToggle").addEventListener("click", () => {
    const c = document.documentElement.getAttribute("data-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", c === "dark" ? "light" : "dark");
  });
  const narrow = window.matchMedia("(max-width: 600px)");
  const setView = () => { VB = narrow.matches ? [-1, -2, 2, 2] : [-1.5, -2, 3, 2]; svg.setAttribute("viewBox", VB.join(" ")); render(); refresh(); };
  narrow.addEventListener("change", setView);
  let rt = null;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 150); });

  window.__J = { Jf, solve, toD, chooseValue, chooseTau, state: () => ({ home, cval }) };
  setView();
})();
