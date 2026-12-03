(function () {
  // ---------- complex numbers as [re, im] ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const sc = (a, s) => [a[0] * s, a[1] * s];
  const cexp = (a) => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; };
  const cabs = (a) => Math.hypot(a[0], a[1]);
  const cpow = (a, n) => { let r = [1, 0]; for (let i = 0; i < n; i++) r = mul(r, a); return r; };
  const PI = Math.PI;

  // ---------- fold tau into the keyhole F (Lesson 7), remembering c tau + d ----------
  function reduce(t) {
    let g = [1, 0, 0, 1];
    for (let k = 0; k < 300; k++) {
      const n = Math.round(t[0]);
      if (n) { t = [t[0] - n, t[1]]; g = [g[0] - n * g[2], g[1] - n * g[3], g[2], g[3]]; }
      const r2 = t[0] * t[0] + t[1] * t[1];
      if (r2 < 1 - 1e-12) { t = [-t[0] / r2, t[1] / r2]; g = [-g[2], -g[3], g[0], g[1]]; } else break;
    }
    return { t, g };
  }

  // ---------- g2, g3 and Delta for the lattice Z + tau Z (thesis Theorems 4.7.3 and 4.9.1) ----------
  // g2 = (4 pi^4 / 3)(1 + 240 sum sigma3(n) q^n),  g3 = (8 pi^6 / 27)(1 - 504 sum sigma5(n) q^n),  q = e^{2 pi i tau}
  // Delta = (2 pi)^12 q prod (1 - q^n)^24.  Away from the keyhole: g2(tau) = (c tau + d)^(-4) g2(tau'), and so on.
  const NS = 10, S3 = [0], S5 = [0];
  for (let n = 1; n <= NS; n++) { let a = 0, b = 0; for (let d = 1; d <= n; d++) if (n % d === 0) { a += d ** 3; b += d ** 5; } S3.push(a); S5.push(b); }
  const C2 = (4 * PI ** 4) / 3, C3 = (8 * PI ** 6) / 27, C12 = (2 * PI) ** 12;
  // normalised: E4 = g2/C2, E6 = g3/C3, D = Delta/C12
  function forms(tau) {
    const r = reduce(tau), t = r.t, q = cexp([-2 * PI * t[1], 2 * PI * t[0]]);
    let e4 = [1, 0], e6 = [1, 0], pr = [1, 0], qn = [1, 0];
    for (let n = 1; n <= NS; n++) {
      qn = mul(qn, q);
      e4 = add(e4, sc(qn, 240 * S3[n]));
      e6 = sub(e6, sc(qn, 504 * S5[n]));
      pr = mul(pr, [1 - qn[0], -qn[1]]);
    }
    let d = mul(q, cpow(pr, 24));
    const j = [r.g[2] * tau[0] + r.g[3], r.g[2] * tau[1]]; // c tau + d
    const j2 = mul(j, j), j4 = mul(j2, j2), j6 = mul(j4, j2), j12 = mul(j6, j6);
    return { E4: div(e4, j4), E6: div(e6, j6), D: div(d, j12), r, j };
  }

  // ---------- the roots alpha, beta, gamma: p at the half-periods (thesis Theorem 4.4.10) ----------
  // From theta functions on the reduced lattice (DLMF 23.6.2-23.6.4), then moved back by the factor (c tau + d)^(-2).
  function theta0(tp) {
    const qq = cexp([-PI * tp[1], PI * tp[0]]);
    let t2 = [0, 0], t4 = [1, 0];
    for (let n = 0; n < 10; n++) {
      const h = (n + 0.5) * (n + 0.5);
      t2 = add(t2, sc(cexp([-PI * tp[1] * h, PI * tp[0] * h]), 2));
      if (n) t4 = add(t4, sc(cexp([-PI * tp[1] * n * n, PI * tp[0] * n * n]), n % 2 ? -2 : 2));
    }
    return { t2: cpow(t2, 4), t4: cpow(t4, 4) };
  }
  // p for the lattice Z + tau Z at a point z, via p = e3 + [pi th2 th3 th4(pi z)/th1(pi z)]^2 on the reduced lattice
  function wpAt(z, tau) {
    const r = reduce(tau), tp = r.t;
    const lam = [r.g[2] * tau[0] + r.g[3], r.g[2] * tau[1]];
    let w = div(z, lam);
    const v = Math.round(w[1] / tp[1]); w = [w[0] - v * tp[0], w[1] - v * tp[1]]; w = [w[0] - Math.round(w[0]), w[1]];
    const qa = [], qb = [];
    for (let n = 0; n < 10; n++) {
      const h = (n + 0.5) * (n + 0.5);
      qa.push(cexp([-PI * tp[1] * h, PI * tp[0] * h])); qb.push(cexp([-PI * tp[1] * n * n, PI * tp[0] * n * n]));
    }
    let t2 = [0, 0], t3 = [1, 0];
    for (let n = 0; n < 10; n++) { t2 = add(t2, sc(qa[n], 2)); if (n) t3 = add(t3, sc(qb[n], 2)); }
    const a = PI * w[0], b = PI * w[1];
    let s1 = [0, 0], s4 = [1, 0];
    for (let n = 0; n < 10; n++) {
      const m = 2 * n + 1;
      s1 = add(s1, sc(mul(qa[n], [Math.sin(m * a) * Math.cosh(m * b), Math.cos(m * a) * Math.sinh(m * b)]), n % 2 ? -2 : 2));
      if (n) { const m2 = 2 * n; s4 = add(s4, sc(mul(qb[n], [Math.cos(m2 * a) * Math.cosh(m2 * b), -Math.sin(m2 * a) * Math.sinh(m2 * b)]), n % 2 ? -2 : 2)); }
    }
    const k = mul(sc(mul(t2, t3), PI), div(s4, s1));
    const th = theta0(tp), e3 = sc(add(sc(th.t2, 2), th.t4), -(PI * PI) / 3);
    return div(add(e3, mul(k, k)), mul(lam, lam));
  }

  // ---------- state ----------
  let tau = [0.31, 1.07], which = "D";
  const $ = (id) => document.getElementById(id);

  // ---------- the half-plane picture, coloured by the chosen function ----------
  const canvas = $("cv"), ctx = canvas.getContext("2d"), svg = $("ov");
  let VB = [-1.5, -2, 3, 2];
  function colour(f, out, k) {
    const r = cabs(f);
    if (!isFinite(r)) { out[k] = out[k + 1] = out[k + 2] = 255; out[k + 3] = 255; return; }
    const hue = (Math.atan2(f[1], f[0]) / (2 * PI) + 1) % 1;
    // brightness on a logarithmic scale, because Delta ranges over many orders of magnitude
    const lg = Math.log10(r + 1e-300);
    const light = 1 / (1 + Math.exp(-lg / 1.6));
    const band = lg * 2 - Math.floor(lg * 2);
    const l = (0.05 + 0.9 * light) * (0.85 + 0.15 * band);
    const q = l < 0.5 ? l * 2 : 1, p = 2 * l - q;
    const ch = (tt) => { tt = (tt + 1) % 1; if (tt < 1 / 6) return p + (q - p) * 6 * tt; if (tt < 0.5) return q; if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6; return p; };
    out[k] = 255 * ch(hue + 1 / 3); out[k + 1] = 255 * ch(hue); out[k + 2] = 255 * ch(hue - 1 / 3); out[k + 3] = 255;
  }
  function render() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.max(2, Math.round(rect.width * dpr)), H = Math.max(2, Math.round(rect.height * dpr));
    canvas.width = W; canvas.height = H;
    const img = ctx.createImageData(W, H), d = img.data;
    const sx = VB[2] / W, sy = VB[3] / H, key = which === "g2" ? "E4" : which === "g3" ? "E6" : "D";
    for (let y = 0; y < H; y++) {
      const im = -(VB[1] + (y + 0.5) * sy);
      for (let x = 0; x < W; x++) {
        const k = (y * W + x) * 4;
        if (im < 0.012) { d[k] = d[k + 1] = d[k + 2] = 40; d[k + 3] = 255; continue; }
        colour(forms([VB[0] + (x + 0.5) * sx, im])[key], d, k);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const SVGNS = "http://www.w3.org/2000/svg";
  function el(name, attrs, text) {
    const e = document.createElementNS(SVGNS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function overlay() {
    svg.innerHTML = "";
    // the keyhole F from Lessons 6 and 7
    const R3 = Math.sqrt(3) / 2;
    let p = `M-0.5 -3 L-0.5 ${-R3}`;
    for (let i = 1; i <= 30; i++) { const t = (2 * PI) / 3 - (i / 30) * (PI / 3); p += ` L${Math.cos(t).toFixed(4)} ${(-Math.sin(t)).toFixed(4)}`; }
    p += " L0.5 -3";
    svg.appendChild(el("path", { d: p, class: "fd-edge" }));
    [[0, 1, "i"], [0.5, R3, "ρ"], [-0.5, R3, "ρ²"]].forEach(([x, y, n]) => svg.appendChild(el("text", { x: x + (x > 0 ? 0.06 : x < 0 ? -0.06 : 0.045), y: -y + 0.08, class: "ax-lab" }, n)));
    for (let x = -1; x <= 1; x++) svg.appendChild(el("text", { x, y: -0.03, class: "ax-lab" }, String(x).replace("-", "−")));
    const P = [tau[0], -tau[1]];
    svg.appendChild(el("circle", { cx: P[0], cy: P[1], r: 0.045, class: "tau-pt", "data-h": "t" }));
    svg.appendChild(el("text", { x: P[0] + 0.06, y: P[1] - 0.05, class: "tau-lab" }, "τ"));
  }

  // ---------- the small pictures: the lattice, and the three roots ----------
  function drawLattice() {
    const m = $("latMini"); m.innerHTML = "";
    // centre on the cell 0, 1, 1 + tau, tau and fit about three cells across
    const s = 1.25 / Math.max(1, cabs(tau), cabs(add([1, 0], tau)) * 0.8), c = sc(add([1, 0], tau), 0.5);
    m.setAttribute("viewBox", "-2.2 -2.2 4.4 4.4");
    const tr = (z) => [(z[0] - c[0]) * s, -(z[1] - c[1]) * s];
    const cell = [[0, 0], [1, 0], add([1, 0], tau), tau].map((z) => tr(z).map((v) => v.toFixed(3)).join(" "));
    m.appendChild(el("path", { d: "M" + cell.join("L") + "Z", class: "lcell" }));
    for (let a = -30; a <= 30; a++) for (let b = -30; b <= 30; b++) {
      const p = tr(add([a, 0], sc(tau, b)));
      if (Math.abs(p[0]) > 2.15 || Math.abs(p[1]) > 2.15) continue;
      m.appendChild(el("circle", { cx: p[0], cy: p[1], r: 0.07, class: a || b ? "lp" : "lp0" }));
    }
  }
  function drawRoots(rs) {
    const m = $("rootMini"); m.innerHTML = "";
    const big = Math.max(...rs.map(cabs)) * 1.35 || 1;
    const s = 1.8 / big;
    m.setAttribute("viewBox", "-2.2 -2.2 4.4 4.4");
    m.appendChild(el("line", { x1: -2.2, y1: 0, x2: 2.2, y2: 0, class: "ax" }));
    m.appendChild(el("line", { x1: 0, y1: -2.2, x2: 0, y2: 2.2, class: "ax" }));
    const pts = rs.map((z) => [z[0] * s, -z[1] * s]);
    m.appendChild(el("path", { d: "M" + pts.map((p) => p[0].toFixed(3) + " " + p[1].toFixed(3)).join("L") + "Z", class: "tri" }));
    ["α", "β", "γ"].forEach((n, i) => {
      m.appendChild(el("circle", { cx: pts[i][0], cy: pts[i][1], r: 0.11, class: "rt" }));
      m.appendChild(el("text", { x: pts[i][0] + 0.14, y: pts[i][1] - 0.12, class: "rl" }, n));
    });
  }

  // ---------- readout ----------
  function num(z) {
    const f = (x) => {
      const a = Math.abs(x);
      if (a < 5e-4 * Math.max(1, cabs(z))) return "0";
      if (a >= 1e5 || a < 1e-3) { const e = Math.floor(Math.log10(a)), m = x / 10 ** e; return m.toFixed(2) + "×10" + sup(e); }
      return x.toPrecision(4).replace(/\.?0+$/, "");
    };
    const re = f(z[0]).replace("-", "−"), im0 = f(Math.abs(z[1])), im = im0 === "1" ? "" : im0;
    if (im0 === "0") return re;
    if (re === "0") return (z[1] < 0 ? "−" : "") + im + "i";
    return re + (z[1] < 0 ? " − " : " + ") + im + "i";
  }
  function sup(e) { const m = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" }; return String(e).split("").map((c) => m[c]).join(""); }

  function compute() {
    const F = forms(tau);
    const g2 = sc(F.E4, C2), g3 = sc(F.E6, C3), D = sc(F.D, C12);
    const al = wpAt([0.5, 0], tau), be = wpAt(sc(tau, 0.5), tau), ga = wpAt(sc(add([1, 0], tau), 0.5), tau);
    const prod = mul(mul(sub(al, be), sub(be, ga)), sub(ga, al));
    const D16 = sc(mul(prod, prod), 16);
    const g2r = sc(add(add(mul(al, be), mul(be, ga)), mul(ga, al)), -4), g3r = sc(mul(mul(al, be), ga), 4);
    return { g2, g3, D, al, be, ga, D16, g2r, g3r, Dg: sub(mul(mul(g2, g2), g2), sc(mul(g3, g3), 27)) };
  }
  function readout() {
    const c = compute();
    const agree = (a, b) => cabs(sub(a, b)) <= 1e-6 * Math.max(1, cabs(a));
    $("ro").innerHTML =
      `τ = ${num(tau)}<br>` +
      `g₂ = ${num(c.g2)}<br>g₃ = ${num(c.g3)}<br>Δ = g₂³ − 27g₃² = ${num(c.Dg)}<br>` +
      `<span style="color:var(--color-text-muted)">Roots of 4w³ − g₂w − g₃ (℘ at the half-periods):</span><br>` +
      `α = ${num(c.al)}<br>β = ${num(c.be)}<br>γ = ${num(c.ga)}<br>` +
      `16(α − β)²(β − γ)²(γ − α)² = ${num(c.D16)} ${agree(c.D16, c.D) ? "✓ equals Δ" : ""}`;
    drawLattice();
    drawRoots([c.al, c.be, c.ga]);
    let note = "";
    if (Math.abs(c.g3[0]) + Math.abs(c.g3[1]) < 1e-3 * cabs(c.g2)) note = "g₃ = 0 here: this lattice is square (up to turning and scaling), and the roots sit symmetrically about 0.";
    else if (Math.abs(c.g2[0]) + Math.abs(c.g2[1]) < 1e-3 * cabs(c.g3)) note = "g₂ = 0 here: this lattice is made of equilateral triangles, and the roots form an equilateral triangle.";
    else if (Math.abs(c.g2[1]) < 1e-6 * cabs(c.g2) && Math.abs(c.g3[1]) < 1e-6 * Math.max(1, cabs(c.g3))) note = "g₂ and g₃ are real here, so the cubic has real coefficients.";
    $("note").textContent = note;
  }

  // ---------- input ----------
  let drag = false;
  const toWorld = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, -q.y]; };
  function moveTo(z) {
    tau = [Math.max(VB[0] + 0.02, Math.min(VB[0] + VB[2] - 0.02, z[0])), Math.max(0.12, Math.min(-VB[1] - 0.03, z[1]))];
    overlay(); readout();
  }
  svg.addEventListener("pointerdown", (e) => { drag = true; svg.setPointerCapture(e.pointerId); moveTo(toWorld(e)); e.preventDefault(); });
  svg.addEventListener("pointermove", (e) => { if (drag) moveTo(toWorld(e)); });
  svg.addEventListener("pointerup", () => (drag = false));
  svg.addEventListener("pointercancel", () => (drag = false));

  document.querySelectorAll("[data-fn]").forEach((b) => b.addEventListener("click", () => {
    which = b.dataset.fn;
    document.querySelectorAll("[data-fn]").forEach((o) => o.setAttribute("aria-pressed", o === b ? "true" : "false"));
    $("fnHelp").innerHTML = HELP[which];
    render();
  }));
  const HELP = {
    g2: "Colouring by <strong>g₂</strong>. Black spots are its zeros: ρ and every point the modular group carries it to.",
    g3: "Colouring by <strong>g₃</strong>. Black spots are its zeros: i and every point the modular group carries it to.",
    D: "Colouring by <strong>Δ</strong>. There are no black spots in the half-plane: Δ is never zero. It only fades towards zero at the edges: far up the picture, and at the fractions on the real axis.",
  };
  document.querySelectorAll("[data-tau]").forEach((b) => b.addEventListener("click", () => { const [x, y] = b.dataset.tau.split(",").map(Number); moveTo([x, y]); }));
  $("resetBtn").addEventListener("click", () => moveTo([0.31, 1.07]));
  $("themeToggle").addEventListener("click", () => {
    const c = document.documentElement.getAttribute("data-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", c === "dark" ? "light" : "dark");
  });

  const narrow = window.matchMedia("(max-width: 600px)");
  const setView = () => { VB = narrow.matches ? [-1, -2, 2, 2] : [-1.5, -2, 3, 2]; svg.setAttribute("viewBox", VB.join(" ")); render(); overlay(); readout(); };
  narrow.addEventListener("change", setView);
  let rt = null;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 150); });

  window.__disc = { forms, wpAt, compute, setTau: (t) => { tau = t; readout(); } };
  $("fnHelp").innerHTML = HELP.D;
  setView();
})();
