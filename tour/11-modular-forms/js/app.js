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
  const PI = Math.PI, R3 = Math.sqrt(3) / 2;

  // ---------- fold z into the keyhole (Lesson 7), keeping the matrix gamma with gamma z = z' ----------
  function fold(z) {
    let t = z.slice(), g = [1, 0, 0, 1];
    for (let k = 0; k < 300; k++) {
      const n = Math.round(t[0]);
      if (n) { t = [t[0] - n, t[1]]; g = [g[0] - n * g[2], g[1] - n * g[3], g[2], g[3]]; }
      const r2 = t[0] * t[0] + t[1] * t[1];
      if (r2 < 1 - 1e-12) { t = [-t[0] / r2, t[1] / r2]; g = [-g[2], -g[3], g[0], g[1]]; } else break;
    }
    if (g[2] < 0 || (g[2] === 0 && g[3] < 0)) g = g.map((x) => -x);
    return { t, g };
  }

  // ---------- the forms, normalised so the constant term is 1 (Delta: first term q) ----------
  // E4 = 1 + 240 sum sigma3(n) q^n, E6 = 1 - 504 sum sigma5(n) q^n, E8 = E4^2, E10 = E4 E6,
  // D = q prod (1 - q^n)^24 = Delta / (2 pi)^12.  G_k is 2 zeta(k) E_k (thesis Section 4.7).
  const NS = 12, S3 = [0], S5 = [0];
  for (let n = 1; n <= NS; n++) { let a = 0, b = 0; for (let d = 1; d <= n; d++) if (n % d === 0) { a += d ** 3; b += d ** 5; } S3.push(a); S5.push(b); }
  function basic(t) {
    const q = cexp([-2 * PI * t[1], 2 * PI * t[0]]);
    let e4 = [1, 0], e6 = [1, 0], pr = [1, 0], qn = [1, 0];
    for (let n = 1; n <= NS; n++) {
      qn = mul(qn, q);
      e4 = add(e4, sc(qn, 240 * S3[n])); e6 = sub(e6, sc(qn, 504 * S5[n]));
      const f = [1 - qn[0], -qn[1]], f2 = mul(f, f), f4 = mul(f2, f2), f8 = mul(f4, f4);
      pr = mul(pr, mul(mul(f8, f8), f8));
    }
    return { 4: e4, 6: e6, 8: mul(e4, e4), 10: mul(e4, e6), 12: mul(q, pr) };
  }
  const WEIGHT = { G4: 4, G6: 6, G8: 8, G10: 10, D: 12 };
  // f(z) = (cz + d)^(-k) f(gamma z): the growth factor carries the value from the keyhole back to z
  function value(name, z) {
    const k = WEIGHT[name], F = fold(z), j = [F.g[2] * z[0] + F.g[3], F.g[2] * z[1]];
    const fz = basic(F.t)[k];
    return { f: div(fz, cpow(j, k)), fz, j, F, k };
  }

  // ---------- state ----------
  let which = "G4", corrected = false, zpt = [1.37, 0.31];
  const $ = (id) => document.getElementById(id);

  // ---------- the picture ----------
  const canvas = $("cv"), ctx = canvas.getContext("2d"), svg = $("ov");
  let VB = [-1.5, -2, 3, 2];
  function hsl(hue, l, out, k) {
    const q = l < 0.5 ? l * 2 : 1, p = 2 * l - q;
    const ch = (tt) => { tt = (tt + 1) % 1; if (tt < 1 / 6) return p + (q - p) * 6 * tt; if (tt < 0.5) return q; if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6; return p; };
    out[k] = 255 * ch(hue + 1 / 3); out[k + 1] = 255 * ch(hue); out[k + 2] = 255 * ch(hue - 1 / 3); out[k + 3] = 255;
  }
  function colourRaw(f, out, k) {
    const r = cabs(f);
    if (!isFinite(r)) { out[k] = out[k + 1] = out[k + 2] = 255; out[k + 3] = 255; return; }
    const lg = Math.log10(r + 1e-300), light = 1 / (1 + Math.exp(-lg / 1.3)), band = lg * 2 - Math.floor(lg * 2);
    hsl((Math.atan2(f[1], f[0]) / (2 * PI) + 1) % 1, (0.05 + 0.9 * light) * (0.85 + 0.15 * band), out, k);
  }
  // with the growth factor removed only the size is meaningful: |f(z)| (Im z)^(k/2) is the same in every tile
  function colourSize(m, ref, out, k) {
    if (!(m > 0)) { out[k] = out[k + 1] = out[k + 2] = 0; out[k + 3] = 255; return; }
    const lg = Math.log10(m / ref), s = 1 / (1 + Math.exp(-lg / 0.35)), band = lg * 4 - Math.floor(lg * 4);
    // dark violet (small) through orange to pale yellow (large), with contour bands
    const hue = 0.78 - 0.66 * s;
    hsl((hue + 1) % 1, (0.04 + 0.78 * s) * (0.86 + 0.14 * band), out, k);
  }
  function render() {
    const rect = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.max(2, Math.round(rect.width * dpr)), H = Math.max(2, Math.round(rect.height * dpr));
    canvas.width = W; canvas.height = H;
    const img = ctx.createImageData(W, H), d = img.data, sx = VB[2] / W, sy = VB[3] / H, kk = WEIGHT[which];
    // size scale: the corrected size at 1.5i, the same for every tile
    const refC = cabs(basic([0, 1.5])[kk]) * Math.pow(1.5, kk / 2);
    for (let y = 0; y < H; y++) {
      const im = -(VB[1] + (y + 0.5) * sy);
      for (let x = 0; x < W; x++) {
        const k = (y * W + x) * 4;
        if (im < 0.01) { d[k] = d[k + 1] = d[k + 2] = 40; d[k + 3] = 255; continue; }
        const v = value(which, [VB[0] + (x + 0.5) * sx, im]).f;
        if (corrected) colourSize(cabs(v) * Math.pow(im, kk / 2), refC, d, k); else colourRaw(v, d, k);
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
    let p = `M-0.5 -3 L-0.5 ${-R3}`;
    for (let i = 1; i <= 30; i++) { const t = (2 * PI) / 3 - (i / 30) * (PI / 3); p += ` L${Math.cos(t).toFixed(4)} ${(-Math.sin(t)).toFixed(4)}`; }
    svg.appendChild(el("path", { d: p + " L0.5 -3", class: "fd-edge" }));
    [[0, 1, "i"], [0.5, R3, "ρ"], [-0.5, R3, "ρ²"]].forEach(([x, y, s]) => svg.appendChild(el("text", { x: x + (x > 0 ? 0.06 : x < 0 ? -0.06 : 0.045), y: -y + 0.08, class: "ax-lab" }, s)));
    for (let x = -1; x <= 1; x++) svg.appendChild(el("text", { x, y: -0.03, class: "ax-lab" }, String(x).replace("-", "−")));
    const v = value(which, zpt), t = v.F.t;
    svg.appendChild(el("path", { d: `M${zpt[0]} ${-zpt[1]} L${t[0]} ${-t[1]}`, class: "link-line" }));
    svg.appendChild(el("circle", { cx: zpt[0], cy: -zpt[1], r: 0.04, class: "z-pt" }));
    svg.appendChild(el("text", { x: zpt[0] + 0.05, y: -zpt[1] - 0.05, class: "tau-lab" }, "z"));
    svg.appendChild(el("circle", { cx: t[0], cy: -t[1], r: 0.045, class: "home-pt" }));
    svg.appendChild(el("text", { x: t[0] + 0.06, y: -t[1] - 0.05, class: "tau-lab" }, "z′"));
  }

  // ---------- readout ----------
  function num(z) {
    const f = (x) => {
      const a = Math.abs(x);
      if (a < 5e-5 * Math.max(1e-300, cabs(z))) return "0";
      if (a >= 1e5 || a < 1e-3) { const e = Math.floor(Math.log10(a)); return (x / 10 ** e).toFixed(3) + "×10" + sup(e); }
      return x.toPrecision(5).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
    };
    const re = f(z[0]).replace("-", "−"), im0 = f(Math.abs(z[1])), im = im0 === "1" ? "" : im0;
    if (im0 === "0") return re;
    if (re === "0") return (z[1] < 0 ? "−" : "") + im + "i";
    return re + (z[1] < 0 ? " − " : " + ") + im + "i";
  }
  function sup(e) { const m = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" }; return String(e).split("").map((c) => m[c]).join(""); }
  const NAME = { G4: "G₄", G6: "G₆", G8: "G₈", G10: "G₁₀", D: "Δ" };
  const ZEROS = {
    G4: "one zero, at ρ",
    G6: "one zero, at i",
    G8: "a double zero, at ρ",
    G10: "two zeros, one at ρ and one at i",
    D: "no zeros in the half-plane; it is zero only at i∞ (a cusp form)",
  };
  function readout() {
    const v = value(which, zpt), [a, b, c, d] = v.F.g, k = v.k;
    const growth = cpow(v.j, k), rhs = mul(growth, v.f);
    const ok = cabs(sub(rhs, v.fz)) <= 1e-9 * Math.max(1e-300, cabs(v.fz));
    const inv = cabs(v.f) * Math.pow(zpt[1], k / 2), inv2 = cabs(v.fz) * Math.pow(v.F.t[1], k / 2);
    $("ro").innerHTML =
      `${NAME[which]} has weight k = ${k}<br>` +
      `z = ${num(zpt)}<br>` +
      `γ = [${[a, b, c, d].map((x) => String(x).replace("-", "−")).join(" ").replace(/^(\S+ \S+) /, "$1; ")}] folds it to z′ = γz = ${num(v.F.t)}<br>` +
      `growth factor (cz + d)<sup>${k}</sup> = ${num(growth)}<br>` +
      `${NAME[which]}(z′) = ${num(v.fz)}<br>` +
      `(cz + d)<sup>${k}</sup>·${NAME[which]}(z) = ${num(rhs)} ${ok ? "✓ the same" : ""}<br>` +
      `<span style="color:var(--color-text-muted)">Size with the growth factor removed, |f|·(Im)<sup>${k}/2</sup>: ${num([inv, 0])} at z, ${num([inv2, 0])} at z′</span>`;
    $("wf").innerHTML = `Zeros in the keyhole: ${NAME[which]} has ${ZEROS[which]}. Lesson 12 explains why.<br><span style="color:var(--color-text-muted)">Values are scaled so the series start at 1 (Δ at q): G<sub>k</sub>/2ζ(k) and Δ/(2π)¹².</span>`;
  }
  const HELP = {
    raw: "Colour shows f(z) itself. The keyhole's pattern does <strong>not</strong> simply repeat: each copy is twisted and stretched by the growth factor.",
    cor: "Brightness shows |f(z)|·(Im z)<sup>k/2</sup>, the size with the growth factor taken out. Now the same pattern repeats in every tile, exactly as J did.",
  };

  // ---------- input ----------
  let drag = false;
  const toWorld = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, -q.y]; };
  function moveTo(z) { zpt = [Math.max(VB[0] + 0.02, Math.min(VB[0] + VB[2] - 0.02, z[0])), Math.max(0.05, Math.min(-VB[1] - 0.03, z[1]))]; overlay(); readout(); }
  svg.addEventListener("pointerdown", (e) => { drag = true; svg.setPointerCapture(e.pointerId); moveTo(toWorld(e)); e.preventDefault(); });
  svg.addEventListener("pointermove", (e) => { if (drag) moveTo(toWorld(e)); });
  svg.addEventListener("pointerup", () => (drag = false));
  svg.addEventListener("pointercancel", () => (drag = false));
  document.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => {
    which = b.dataset.f;
    document.querySelectorAll("[data-f]").forEach((o) => o.setAttribute("aria-pressed", o === b ? "true" : "false"));
    render(); overlay(); readout();
  }));
  document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => {
    corrected = b.dataset.view === "cor";
    document.querySelectorAll("[data-view]").forEach((o) => o.setAttribute("aria-pressed", o === b ? "true" : "false"));
    $("viewHelp").innerHTML = HELP[b.dataset.view];
    render();
  }));
  $("resetBtn").addEventListener("click", () => moveTo([1.37, 0.31]));
  $("themeToggle").addEventListener("click", () => {
    const c = document.documentElement.getAttribute("data-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", c === "dark" ? "light" : "dark");
  });
  const narrow = window.matchMedia("(max-width: 600px)");
  const setView = () => { VB = narrow.matches ? [-1, -2, 2, 2] : [-1.5, -2, 3, 2]; svg.setAttribute("viewBox", VB.join(" ")); if (narrow.matches && zpt[0] > 0.95) zpt = [0.62, 0.31]; render(); overlay(); readout(); };
  narrow.addEventListener("change", setView);
  let rt = null;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 150); });

  window.__mf = { value, fold, basic, setWhich: (w) => { which = w; }, setZ: moveTo };
  $("viewHelp").innerHTML = HELP.raw;
  setView();
})();
