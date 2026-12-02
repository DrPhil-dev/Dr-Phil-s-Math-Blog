(function () {
  // ---------- complex numbers as [re, im] ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const sc = (a, s) => [a[0] * s, a[1] * s];
  const cexp = (a) => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; };
  const cabs = (a) => Math.hypot(a[0], a[1]);
  const PI = Math.PI;

  // ---------- one period: f(z) = tan(pi z / w) ----------
  function tanPer(z, w) {
    const u = sc(div(z, w), PI); // tan u = -i (e^{2iu} - 1)/(e^{2iu} + 1)
    const e = cexp([-2 * u[1], 2 * u[0]]);
    if (!isFinite(e[0])) return [0, 1];
    const t = div([e[0] - 1, e[1]], [e[0] + 1, e[1]]);
    return [t[1], -t[0]];
  }

  // ---------- two periods: Weierstrass's p via theta functions ----------
  // For the lattice Z + tZ with t in the keyhole F (Lesson 7), nome q = e^{i pi t}:
  // p(w) = (pi th2 th3 th4(pi w)/th1(pi w))^2 - (pi^2/3)(th2^4 + th3^4)
  const NT = 9;
  function thetaData(t) {
    const qa = [], qb = [];
    for (let n = 0; n < NT; n++) {
      const h = (n + 0.5) * (n + 0.5);
      qa.push(cexp([-PI * t[1] * h, PI * t[0] * h]));
      qb.push(cexp([-PI * t[1] * n * n, PI * t[0] * n * n]));
    }
    let t2 = [0, 0], t3 = [1, 0];
    for (let n = 0; n < NT; n++) { t2 = add(t2, sc(qa[n], 2)); if (n) t3 = add(t3, sc(qb[n], 2)); }
    const t22 = mul(t2, t2), t32 = mul(t3, t3);
    const c = sc(add(mul(t22, t22), mul(t32, t32)), (PI * PI) / 3);
    return { t, qa, qb, k: sc(mul(t2, t3), PI), c };
  }
  function wpTheta(w, D) {
    // move w to the cell around 0, so the series behave
    const t = D.t, v = Math.round(w[1] / t[1]);
    w = [w[0] - v * t[0], w[1] - v * t[1]];
    w = [w[0] - Math.round(w[0]), w[1]];
    const a = PI * w[0], b = PI * w[1];
    let s1 = [0, 0], s4 = [1, 0];
    for (let n = 0; n < NT; n++) {
      const m = 2 * n + 1, ch = Math.cosh(m * b), sh = Math.sinh(m * b);
      const sn = [Math.sin(m * a) * ch, Math.cos(m * a) * sh];
      s1 = add(s1, sc(mul(D.qa[n], sn), n % 2 ? -2 : 2));
      if (n) {
        const m2 = 2 * n, ch2 = Math.cosh(m2 * b), sh2 = Math.sinh(m2 * b);
        const cs = [Math.cos(m2 * a) * ch2, -Math.sin(m2 * a) * sh2];
        s4 = add(s4, sc(mul(D.qb[n], cs), n % 2 ? -2 : 2));
      }
    }
    const r = mul(D.k, div(s4, s1));
    return sub(mul(r, r), D.c);
  }

  // reduce the shape t into the keyhole F, keeping track of the matrix (as in Lesson 7)
  function reduceTau(t) {
    let g = [1, 0, 0, 1];
    for (let k = 0; k < 200; k++) {
      const n = Math.round(t[0]);
      if (n) { t = [t[0] - n, t[1]]; g = [g[0] - n * g[2], g[1] - n * g[3], g[2], g[3]]; }
      const r2 = t[0] * t[0] + t[1] * t[1];
      if (r2 < 1 - 1e-12) { t = [-t[0] / r2, t[1] / r2]; g = [-g[2], -g[3], g[0], g[1]]; } else break;
    }
    return { t, g };
  }

  // ---------- the lattice and its function ----------
  let mode = "two";
  let w1 = [1, 0], w2 = [0.35, 1.15], a0 = [-0.62, -0.63], wSingle = [1.3, 0.35];
  let L = null;
  function setupLattice() {
    let A = w1, B = w2;
    let t = div(B, A);
    if (t[1] < 0) { A = sc(A, -1); t = div(B, A); }
    const r = reduceTau(t), [ga, gb, gc, gd] = r.g;
    // lam = c t + d; the lattice is (A lam) times (Z + t' Z)
    let lam = mul(A, [gc * t[0] + gd, gc * t[1]]);
    // the basis (lam, lam t') and its negative build the same lattice; point the first one roughly along w1
    if (lam[0] * w1[0] + lam[1] * w1[1] < 0) lam = sc(lam, -1);
    const D = thetaData(r.t);
    L = { A, t, tr: r.t, g: r.g, lam, D, c1: lam, c2: mul(lam, r.t), inv2: div([1, 0], mul(lam, lam)) };
    L.zeros = findZeros();
  }
  function wp(z) { return mul(L.inv2, wpTheta(div(z, L.lam), L.D)); }

  // coordinates of z in the basis w1, w2
  function coords(z) {
    const det = w1[0] * w2[1] - w1[1] * w2[0];
    return [(z[0] * w2[1] - z[1] * w2[0]) / det, (w1[0] * z[1] - w1[1] * z[0]) / det];
  }
  const fromCoords = (s, t) => add(sc(w1, s), sc(w2, t));

  function findZeros() {
    // Newton's method on p, in the lattice's own reduced coordinates
    const f = (w) => wpTheta(w, L.D), h = 1e-6, found = [];
    const tr = L.tr;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      let w = [(i + 0.5) / 5 - 0.5 + ((j + 0.5) / 5 - 0.5) * tr[0], ((j + 0.5) / 5 - 0.5) * tr[1]];
      let ok = false;
      for (let it = 0; it < 80; it++) {
        const fw = f(w);
        const d = sc(sub(f(add(w, [h, 0])), f(sub(w, [h, 0]))), 1 / (2 * h));
        const st = div(fw, d);
        if (!isFinite(st[0]) || !isFinite(st[1])) break;
        w = sub(w, st);
        if (cabs(st) < 1e-13) { ok = true; break; }
      }
      if (!ok && !(cabs(f(w)) < 1e-8)) continue;
      // tidy into the cell -1/2..1/2
      const v = Math.round(w[1] / tr[1]); w = [w[0] - v * tr[0], w[1] - v * tr[1]]; w = [w[0] - Math.round(w[0]), w[1]];
      if (!found.some((u) => sameMod(u, w, tr))) found.push(w);
    }
    // map back to the picture: z = lam * w
    let zs = found.map((w) => ({ z: mul(L.lam, w), mult: 1 }));
    if (zs.length === 1) zs[0].mult = 2; // a double zero, at a half-period
    return zs;
  }
  function sameMod(u, w, tr) {
    const d = sub(u, w), v = d[1] / tr[1], s = d[0] - v * tr[0];
    return Math.abs(v - Math.round(v)) < 1e-5 && Math.abs(s - Math.round(s)) < 1e-5;
  }

  // ---------- colouring ----------
  function colour(f, out, k) {
    const r = cabs(f);
    if (!isFinite(r) || r > 1e12) { out[k] = out[k + 1] = out[k + 2] = 255; out[k + 3] = 255; return; }
    const hue = (Math.atan2(f[1], f[0]) / (2 * PI) + 1) % 1;
    const light = (2 / PI) * Math.atan(Math.pow(r, 0.6));
    const lg = Math.log2(r + 1e-300), fr = lg - Math.floor(lg);
    const l = (0.06 + 0.88 * light) * (0.86 + 0.14 * fr);
    // HSL to RGB, full saturation
    const q = l < 0.5 ? l * 2 : 1, p = 2 * l - q;
    const ch = (tt) => {
      tt = (tt + 1) % 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 0.5) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    out[k] = 255 * ch(hue + 1 / 3); out[k + 1] = 255 * ch(hue); out[k + 2] = 255 * ch(hue - 1 / 3); out[k + 3] = 255;
  }

  // ---------- drawing ----------
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  const canvas = $("cv"), ctx = canvas.getContext("2d"), svg = $("ov");
  let VB = [-3, -2, 6, 4];
  function el(name, attrs, text) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  const S = (z) => [z[0], -z[1]];
  const P = (z) => S(z)[0].toFixed(4) + " " + S(z)[1].toFixed(4);

  // the colouring of one period cell, computed once per lattice and then repeated (this is the double periodicity!)
  let CELL = 300;
  let cellImg = null;
  function computeCell() {
    CELL = quick ? 140 : 300;
    cellImg = new Uint8ClampedArray(CELL * CELL * 4);
    const vals = new Array(CELL * CELL), mags = new Float64Array(CELL * CELL);
    for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) {
      const z = fromCoords((i + 0.5) / CELL - 0.5, (j + 0.5) / CELL - 0.5);
      const v = wp(z);
      vals[j * CELL + i] = v; mags[j * CELL + i] = cabs(v);
    }
    // brightness is measured against the typical size of p on this lattice, so zeros show dark and poles light
    const sorted = Float64Array.from(mags).sort(), scale = sorted[sorted.length >> 1] || 1;
    for (let k = 0; k < vals.length; k++) colour(sc(vals[k], 1 / scale), cellImg, k * 4);
  }

  let quick = false;
  function render() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * (quick ? 0.5 : 1);
    const W = Math.max(2, Math.round(rect.width * dpr)), H = Math.max(2, Math.round(rect.height * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const img = ctx.createImageData(W, H), d = img.data;
    const sx = VB[2] / W, sy = VB[3] / H;
    if (mode === "two") {
      const det = w1[0] * w2[1] - w1[1] * w2[0];
      for (let y = 0; y < H; y++) {
        const im = -(VB[1] + (y + 0.5) * sy);
        for (let x = 0; x < W; x++) {
          const re = VB[0] + (x + 0.5) * sx;
          let s = (re * w2[1] - im * w2[0]) / det + 0.5, t = (w1[0] * im - w1[1] * re) / det + 0.5;
          s -= Math.floor(s); t -= Math.floor(t);
          const ci = Math.min(CELL - 1, (s * CELL) | 0), cj = Math.min(CELL - 1, (t * CELL) | 0);
          const k = (y * W + x) * 4, c = (cj * CELL + ci) * 4;
          d[k] = cellImg[c]; d[k + 1] = cellImg[c + 1]; d[k + 2] = cellImg[c + 2]; d[k + 3] = 255;
        }
      }
    } else {
      for (let y = 0; y < H; y++) {
        const im = -(VB[1] + (y + 0.5) * sy);
        for (let x = 0; x < W; x++) colour(tanPer([VB[0] + (x + 0.5) * sx, im], wSingle), d, (y * W + x) * 4);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function overlay() {
    svg.innerHTML = "";
    const g = el("g", {});
    svg.appendChild(g);
    const big = 14;
    if (mode === "two") {
      // lattice lines and points
      if ($("gridToggle").checked) {
        let path = "";
        for (let n = -big; n <= big; n++) {
          path += "M" + P(add(sc(w1, n), sc(w2, -big))) + "L" + P(add(sc(w1, n), sc(w2, big)));
          path += "M" + P(add(sc(w2, n), sc(w1, -big))) + "L" + P(add(sc(w2, n), sc(w1, big)));
        }
        g.appendChild(el("path", { d: path, class: "lat-line" }));
      }
      // the period parallelogram P_a
      const pa = [a0, add(a0, w1), add(add(a0, w1), w2), add(a0, w2)];
      g.appendChild(el("path", { d: "M" + pa.map(P).join("L") + "Z", class: "par" }));
      // zeros and poles inside P_a
      if ($("zpToggle").checked) inside().forEach((m) => {
        const w = S(m.z);
        g.appendChild(el("circle", { cx: w[0], cy: w[1], r: m.pole ? 0.07 : 0.06, class: m.pole ? "pole-mk" : "zero-mk" }));
        if (m.mult === 2) g.appendChild(el("text", { x: w[0] + 0.08, y: w[1] - 0.08, class: "hlabel" }, "×2"));
      });
      arrow(g, w1, "ω₁", "h1"); arrow(g, w2, "ω₂", "h2");
      if ($("canonToggle").checked) {
        [L.c1, L.c2].forEach((c) => g.appendChild(el("path", { d: "M" + P([0, 0]) + "L" + P(c), class: "canon" })));
      }
      const c = S(a0);
      g.appendChild(el("circle", { cx: c[0], cy: c[1], r: 0.085, class: "handle corner", "data-h": "a" }));
      g.appendChild(el("text", { x: c[0] - 0.08, y: c[1] + 0.24, class: "hlabel" }, "a"));
    } else {
      // the period strip: 0 <= Re(z/w) < 1, between two lines parallel to i w
      const n = [-wSingle[1], wSingle[0]], m = sc(n, big / cabs(n));
      const st = [sub([0, 0], m), add([0, 0], m), add(wSingle, m), sub(wSingle, m)];
      g.appendChild(el("path", { d: "M" + st.map(P).join("L") + "Z", class: "strip" }));
      if ($("zpToggle").checked) for (let k = -12; k <= 12; k++) {
        const z0 = S(sc(wSingle, k)), p0 = S(sc(wSingle, k + 0.5));
        g.appendChild(el("circle", { cx: z0[0], cy: z0[1], r: 0.06, class: "zero-mk" }));
        g.appendChild(el("circle", { cx: p0[0], cy: p0[1], r: 0.07, class: "pole-mk" }));
      }
      arrow(g, wSingle, "ω", "hs");
    }
  }
  function arrow(g, w, label, id) {
    const s = S(w), u = sc(w, 1 / cabs(w));
    const back = S(sub(w, sc(u, 0.12)));
    g.appendChild(el("path", { d: "M0 0L" + back[0] + " " + back[1], class: "vec-shadow" }));
    g.appendChild(el("path", { d: "M0 0L" + back[0] + " " + back[1], class: "vec" }));
    g.appendChild(el("circle", { cx: s[0], cy: s[1], r: 0.09, class: "handle", "data-h": id }));
    g.appendChild(el("text", { x: s[0] + 0.12, y: s[1] - 0.1, class: "hlabel" }, label));
  }

  // the zeros and poles that sit inside the parallelogram P_a
  function inside() {
    const out = [];
    const into = (z) => {
      const c = coords(sub(z, a0));
      return add(a0, fromCoords(c[0] - Math.floor(c[0]), c[1] - Math.floor(c[1])));
    };
    out.push({ z: into([0, 0]), pole: true, mult: 2 });
    L.zeros.forEach((zz) => {
      out.push({ z: into(zz.z), mult: zz.mult });
      if (zz.mult === 1) out.push({ z: into(sc(zz.z, -1)), mult: 1 });
    });
    // with only one zero found and mult 1 the other is its negative; remove accidental duplicates
    return out.filter((m, i) => out.findIndex((o) => cabs(sub(o.z, m.z)) < 1e-6 && !!o.pole === !!m.pole) === i);
  }

  // ---------- readout ----------
  const f2 = (x) => (Math.abs(x) < 0.005 ? "0.00" : x.toFixed(2));
  const cs = (z) => f2(z[0]) + (z[1] < -0.0049 ? " − " : " + ") + f2(Math.abs(z[1])) + "i";
  function readout() {
    if (mode === "single") {
      $("ro").innerHTML =
        `ω = ${cs(wSingle)}<br>f(z) = tan(πz/ω): f(z + ω) = f(z)<br>` +
        `Zeros at nω, poles at (n + ½)ω: one row, repeated in one direction only.`;
      return;
    }
    const ins = inside();
    const zs = ins.filter((m) => !m.pole), ps = ins.filter((m) => m.pole);
    const nz = zs.reduce((s, m) => s + m.mult, 0), np = ps.reduce((s, m) => s + m.mult, 0);
    let sumZ = [0, 0], sumP = [0, 0];
    zs.forEach((m) => (sumZ = add(sumZ, sc(m.z, m.mult))));
    ps.forEach((m) => (sumP = add(sumP, sc(m.z, m.mult))));
    const diff = coords(sub(sumZ, sumP));
    const n1 = Math.round(diff[0]), n2 = Math.round(diff[1]);
    const ok = Math.abs(diff[0] - n1) < 1e-4 && Math.abs(diff[1] - n2) < 1e-4;
    $("ro").innerHTML =
      `ω₁ = ${cs(w1)}, ω₂ = ${cs(w2)}<br>` +
      `τ = ω₂/ω₁ = ${cs(L.t)}<br>` +
      `In the parallelogram: ${nz} zeros, ${np} poles (counted with multiplicity)<br>` +
      `(sum of zeros) − (sum of poles) = ${n1}ω₁ ${n2 < 0 ? "−" : "+"} ${Math.abs(n2)}ω₂ ${ok ? "✓ a lattice point" : "(check)"}<br>` +
      `Canonical shape (Lesson 7): τ′ = ${cs(L.tr)}, in the keyhole F`;
  }

  // ---------- input ----------
  let drag = null, pending = false, rafLattice = false;
  function toWorld(e) {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    return [q.x, -q.y];
  }
  svg.addEventListener("pointerdown", (e) => {
    const h = e.target.getAttribute && e.target.getAttribute("data-h");
    if (!h) return;
    drag = h; svg.setPointerCapture(e.pointerId); e.preventDefault();
  });
  svg.addEventListener("pointermove", (e) => {
    if (!drag) return;
    let z = toWorld(e);
    z = [Math.max(VB[0] + 0.1, Math.min(VB[0] + VB[2] - 0.1, z[0])), Math.max(-(VB[1] + VB[3]) + 0.1, Math.min(-VB[1] - 0.1, z[1]))];
    if (drag === "a") { a0 = z; overlay(); readout(); return; }
    if (cabs(z) < 0.45) z = sc(z, 0.45 / Math.max(cabs(z), 1e-9));
    if (drag === "hs") wSingle = z;
    else {
      const other = drag === "h1" ? w2 : w1;
      const t = div(drag === "h1" ? other : z, drag === "h1" ? z : other);
      // keep the cell from collapsing: the two periods must not line up
      if (Math.abs(t[1]) / Math.max(1, cabs(t)) < 0.18) return;
      if (drag === "h1") w1 = z; else w2 = z;
    }
    quick = true;
    schedule();
  });
  const end = () => { if (!drag) return; drag = null; quick = false; schedule(); };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", end);

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      if (mode === "two") { setupLattice(); computeCell(); }
      render(); overlay(); readout();
    });
  }

  document.querySelectorAll("[data-mode]").forEach((b) =>
    b.addEventListener("click", () => {
      mode = b.dataset.mode;
      document.querySelectorAll("[data-mode]").forEach((o) => o.setAttribute("aria-pressed", o === b ? "true" : "false"));
      document.querySelectorAll("[data-only]").forEach((o) => (o.hidden = o.dataset.only !== mode));
      $("modeHelp").innerHTML = HELP[mode];
      schedule();
    })
  );
  const HELP = {
    single:
      "<strong>One period.</strong> This is f(z) = tan(&pi;z/&omega;). Drag the arrow &omega;. The pattern repeats along &omega; but never in the other direction: the shaded strip holds everything.",
    two:
      "<strong>Two periods.</strong> This is Weierstrass's &weierp;, the simplest elliptic function. Drag the arrows &omega;&#8321; and &omega;&#8322; and the whole picture repeats over the lattice they make. Drag the yellow corner <em>a</em> to slide the parallelogram.",
  };
  ["gridToggle", "canonToggle", "zpToggle"].forEach((id) => $(id).addEventListener("change", () => { overlay(); readout(); }));
  $("resetBtn").addEventListener("click", () => { w1 = [1, 0]; w2 = [0.35, 1.15]; a0 = [-0.62, -0.63]; wSingle = [1.3, 0.35]; schedule(); });
  $("themeToggle").addEventListener("click", () => {
    const c = document.documentElement.getAttribute("data-theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", c === "dark" ? "light" : "dark");
  });

  const narrow = window.matchMedia("(max-width: 600px)");
  const setView = () => { VB = narrow.matches ? [-2.2, -2.2, 4.4, 4.4] : [-3, -2, 6, 4]; svg.setAttribute("viewBox", VB.join(" ")); schedule(); };
  narrow.addEventListener("change", setView);
  window.addEventListener("resize", () => schedule());

  window.__ell = { wp: (z) => wp(z), setup: (a, b) => { w1 = a; w2 = b; setupLattice(); }, zeros: () => L.zeros, inside: () => inside(), reduceTau, wpTheta, thetaData };
  $("modeHelp").innerHTML = HELP.two;
  setView();
})();
