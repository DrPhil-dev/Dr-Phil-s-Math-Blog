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

  // ---------- fold into the keyhole (Lesson 7) ----------
  function reduce(t) {
    for (let k = 0; k < 300; k++) {
      const n = Math.round(t[0]); if (n) t = [t[0] - n, t[1]];
      const r2 = t[0] * t[0] + t[1] * t[1];
      if (r2 < 1 - 1e-12) t = [-t[0] / r2, t[1] / r2]; else break;
    }
    return t;
  }
  function toD(t) {
    t = reduce(t);
    if (Math.abs(t[0] + 0.5) < 1e-9) t = [t[0] + 1, t[1]];
    if (Math.abs(cabs(t) - 1) < 1e-9 && t[0] < -1e-12) t = [-t[0], t[1]];
    return t;
  }

  // ---------- E4, E6 and Delta/(2 pi)^12 on the keyhole ----------
  const NS = 12, S3 = [0], S5 = [0];
  for (let n = 1; n <= NS; n++) { let a = 0, b = 0; for (let d = 1; d <= n; d++) if (n % d === 0) { a += d ** 3; b += d ** 5; } S3.push(a); S5.push(b); }
  function E46(t) {
    const q = cexp([-2 * PI * t[1], 2 * PI * t[0]]);
    let e4 = [1, 0], e6 = [1, 0], pr = [1, 0], qn = [1, 0];
    for (let n = 1; n <= NS; n++) {
      qn = mul(qn, q);
      e4 = add(e4, sc(qn, 240 * S3[n])); e6 = sub(e6, sc(qn, 504 * S5[n]));
      const f = [1 - qn[0], -qn[1]], f2 = mul(f, f), f4 = mul(f2, f2), f8 = mul(f4, f4);
      pr = mul(pr, mul(mul(f8, f8), f8));
    }
    return { e4, e6, D: mul(q, pr) };
  }
  const Jf = (t) => { const v = E46(reduce(t)); return div(cpow(v.e4, 3), sc(v.D, 1728)); };
  function solveJ(c) {
    let best = null;
    for (const y of [0.9, 1.05, 1.3, 1.7, 2.3, 3.2]) for (const x of [-0.45, -0.25, 0, 0.25, 0.45]) {
      let t = [x, Math.max(y, Math.sqrt(1 - x * x) + 0.02)];
      for (let it = 0; it < 100; it++) {
        const h = 1e-6 * Math.max(1, t[1]), f = sub(Jf(t), c);
        const d = sc(sub(Jf(add(t, [h, 0])), Jf(sub(t, [h, 0]))), 1 / (2 * h));
        let st = div(f, d); if (!isFinite(st[0]) || !isFinite(st[1])) break;
        const m = cabs(st); if (m > 0.3) st = sc(st, 0.3 / m);
        t = reduce(sub(t, st)); if (t[1] < 0.05) t = [t[0], 0.05];
        if (m < 1e-13) break;
      }
      const err = cabs(sub(Jf(t), c)) / Math.max(1, cabs(c));
      if (!best || err < best.err) best = { t: toD(t), err };
      if (best.err < 1e-10) return best;
    }
    return best;
  }

  // ---------- the space M_k (thesis Section 6.6) ----------
  // A basis: the products E4^a E6^b with 4a + 6b = k. There are dim M_k of them.
  const dimM = (k) => (k < 0 || k % 2 ? 0 : k % 12 === 2 ? Math.floor(k / 12) : Math.floor(k / 12) + 1);
  const dimS = (k) => (k < 12 ? 0 : Math.max(0, dimM(k) - 1));
  function basisOf(k) {
    const out = [];
    for (let b = 0; 6 * b <= k; b++) { const r = k - 6 * b; if (r % 4 === 0) out.push([r / 4, b]); }
    return out.sort((x, y) => y[0] - x[0]);
  }
  // Every product is E4^a0 E6^b0 (E4^3)^p (E6^2)^(m-p): a0 in {0,1,2}, b0 in {0,1} are fixed by k.
  function shape(k) {
    for (const a0 of [0, 1, 2]) for (const b0 of [0, 1]) { const r = k - 4 * a0 - 6 * b0; if (r >= 0 && r % 12 === 0) return { a0, b0, m: r / 12 }; }
    return null;
  }

  // ---------- state ----------
  let K = 12, coefs = [1, -1].map((c) => c / 1728);
  const $ = (id) => document.getElementById(id);

  // f = sum c_(a,b) E4^a E6^b
  function fval(t, k, cs) {
    const v = E46(t), B = basisOf(k);
    let s = [0, 0];
    B.forEach(([a, b], i) => { s = add(s, sc(mul(cpow(v.e4, a), cpow(v.e6, b)), cs[i] || 0)); });
    return s;
  }

  // ---------- where the zeros are: factor the polynomial in t = E4^3 / E6^2 ----------
  function rootsOf(c) {
    // c[0] + c[1] t + ... + c[n] t^n with c[n] != 0 (real or complex coefficients as [re, im])
    const n = c.length - 1; if (n < 1) return [];
    const lead = c[n], a = c.map((x) => div(x, lead));
    let r = []; for (let i = 0; i < n; i++) r.push(cpow([0.4, 0.9], i + 1));
    for (let it = 0; it < 500; it++) {
      let moved = 0;
      r = r.map((ri, i) => {
        let p = [1, 0]; for (let j = n - 1; j >= 0; j--) p = add(mul(p, ri), a[j]);
        // p is now the monic polynomial at ri
        let p2 = [0, 0]; let pw = [1, 0];
        for (let j = 0; j <= n; j++) { p2 = add(p2, mul(j === n ? [1, 0] : a[j], pw)); pw = mul(pw, ri); }
        let den = [1, 0]; r.forEach((rj, j) => { if (j !== i) den = mul(den, sub(ri, rj)); });
        const st = div(p2, den); moved = Math.max(moved, cabs(st)); return sub(ri, st);
      });
      if (moved < 1e-14) break;
    }
    return r;
  }
  function zeroTally(k, cs) {
    const sh = shape(k), B = basisOf(k);
    if (!sh || cs.every((x) => Math.abs(x) < 1e-15)) return null;
    // coefficient of t^p is the coefficient of E4^(a0 + 3p) E6^(b0 + 2(m - p))
    const poly = []; for (let p = 0; p <= sh.m; p++) { const i = B.findIndex(([a, b]) => a === sh.a0 + 3 * p && b === sh.b0 + 2 * (sh.m - p)); poly.push([i >= 0 ? cs[i] : 0, 0]); }
    let lo = 0; while (lo < poly.length && cabs(poly[lo]) < 1e-14) lo++;
    let hi = poly.length - 1; while (hi >= 0 && cabs(poly[hi]) < 1e-14) hi--;
    const T = { rho: sh.a0 + 3 * lo, i: sh.b0 + 2 * (sh.m - hi), inf: 0, interior: [] };
    rootsOf(poly.slice(lo, hi + 1)).forEach((t) => {
      if (cabs(sub(t, [1, 0])) < 1e-7) { T.inf += 1; return; }
      // E4^3 / E6^2 = t means J = t / (t - 1)
      const J = div(t, sub(t, [1, 0]));
      T.interior.push({ J, at: solveJ(J).t });
    });
    // merge equal interior points (a repeated root)
    const merged = [];
    T.interior.forEach((z) => { const m = merged.find((w) => cabs(sub(w.at, z.at)) < 1e-5); if (m) m.mult++; else merged.push({ ...z, mult: 1 }); });
    T.interior = merged;
    return T;
  }

  // ---------- the picture: size with the growth factor removed ----------
  const canvas = $("cv"), ctx = canvas.getContext("2d"), svg = $("ov");
  let VB = [-1.5, -2, 3, 2];
  function hsl(hue, l, out, k) {
    const q = l < 0.5 ? l * 2 : 1, p = 2 * l - q;
    const ch = (tt) => { tt = (tt + 1) % 1; if (tt < 1 / 6) return p + (q - p) * 6 * tt; if (tt < 0.5) return q; if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6; return p; };
    out[k] = 255 * ch(hue + 1 / 3); out[k + 1] = 255 * ch(hue); out[k + 2] = 255 * ch(hue - 1 / 3); out[k + 3] = 255;
  }
  function render() {
    const rect = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2) * (quick ? 0.5 : 1);
    const W = Math.max(2, Math.round(rect.width * dpr)), H = Math.max(2, Math.round(rect.height * dpr));
    canvas.width = W; canvas.height = H;
    const img = ctx.createImageData(W, H), d = img.data, sx = VB[2] / W, sy = VB[3] / H;
    const live = !coefs.every((c) => Math.abs(c) < 1e-15);
    // reference size: the typical size over the keyhole
    let ref = 0, nref = 0;
    for (const t of [[0, 1.2], [0.3, 1.5], [-0.3, 1.1], [0.1, 2], [0.45, 0.95]]) { const v = cabs(fval(t, K, coefs)) * Math.pow(t[1], K / 2); if (v > 0) { ref += Math.log(v); nref++; } }
    ref = nref ? Math.exp(ref / nref) : 1;
    for (let y = 0; y < H; y++) {
      const im = -(VB[1] + (y + 0.5) * sy);
      for (let x = 0; x < W; x++) {
        const k = (y * W + x) * 4;
        if (im < 0.01 || !live) { d[k] = d[k + 1] = d[k + 2] = 40; d[k + 3] = 255; continue; }
        const t = reduce([VB[0] + (x + 0.5) * sx, im]);
        const m = cabs(fval(t, K, coefs)) * Math.pow(t[1], K / 2);
        const lg = Math.log10(m / ref + 1e-300), s = 1 / (1 + Math.exp(-lg / 0.45)), band = lg * 4 - Math.floor(lg * 4);
        hsl((0.78 - 0.66 * s + 1) % 1, (0.04 + 0.78 * s) * (0.86 + 0.14 * band), d, k);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const NSV = "http://www.w3.org/2000/svg";
  function el(name, attrs, text) { const e = document.createElementNS(NSV, name); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  function overlay(T) {
    svg.innerHTML = "";
    let p = `M-0.5 -3 L-0.5 ${-R3}`;
    for (let i = 1; i <= 30; i++) { const t = (2 * PI) / 3 - (i / 30) * (PI / 3); p += ` L${Math.cos(t).toFixed(4)} ${(-Math.sin(t)).toFixed(4)}`; }
    svg.appendChild(el("path", { d: p + " L0.5 -3", class: "fd-edge" }));
    [[0, 1, "i"], [0.5, R3, "ρ"], [-0.5, R3, "ρ²"]].forEach(([x, y, s]) => svg.appendChild(el("text", { x: x + (x > 0 ? 0.06 : x < 0 ? -0.06 : 0.045), y: -y + 0.08, class: "ax-lab" }, s)));
    for (let x = -1; x <= 1; x++) svg.appendChild(el("text", { x, y: -0.03, class: "ax-lab" }, String(x).replace("-", "−")));
    if (!T) return;
    const dot = (z, lab) => { svg.appendChild(el("circle", { cx: z[0], cy: -z[1], r: 0.04, class: "zero-dot" })); if (lab) svg.appendChild(el("text", { x: z[0] + 0.06, y: -z[1] - 0.05, class: "tau-lab" }, lab)); };
    if (T.rho) dot([0.5, R3], T.rho > 1 ? "×" + T.rho : null);
    if (T.i) dot([0, 1], T.i > 1 ? "×" + T.i : null);
    T.interior.forEach((z) => { if (z.at[1] < -VB[1] - 0.02) dot(z.at, z.mult > 1 ? "×" + z.mult : null); });
    if (T.inf) svg.appendChild(el("text", { x: 0, y: VB[1] + 0.12, class: "tau-lab", "text-anchor": "middle" }, `zero at i∞${T.inf > 1 ? " ×" + T.inf : ""}`));
  }

  // ---------- the panel ----------
  const fr = (n, d) => { if (!n) return "0"; const g = (a, b) => (b ? g(b, a % b) : a); const h = g(n, d); return d / h === 1 ? String(n / h) : `${n / h}/${d / h}`; };
  const sup = (e) => String(e).split("").map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]).join("");
  const mono = ([a, b]) => (a ? "E₄" + (a > 1 ? sup(a) : "") : "") + (b ? "E₆" + (b > 1 ? sup(b) : "") : "") || "1";
  function buildCoefs() {
    const box = $("coefs"); box.innerHTML = "";
    const B = basisOf(K);
    if (!B.length) { box.innerHTML = `<p class="mode-help">There are no modular forms of weight ${K} except 0.</p>`; return; }
    const scale = Math.max(1e-12, ...coefs.map(Math.abs));
    B.forEach((m, i) => {
      const row = document.createElement("div"); row.className = "coef";
      row.innerHTML = `<span>${mono(m)}</span><input type="range" min="-1" max="1" step="0.01" value="${((coefs[i] || 0) / scale).toFixed(2)}" aria-label="coefficient of ${mono(m)}"><span id="cv${i}">${((coefs[i] || 0) / scale).toFixed(2)}</span>`;
      row.querySelector("input").addEventListener("input", (e) => {
        coefs = B.map((_, j) => (j === i ? Number(e.target.value) : (coefs[j] || 0) / scale));
        $("cv" + i).textContent = Number(e.target.value).toFixed(2);
        quick = true; schedule(); clearTimeout(qt); qt = setTimeout(() => { quick = false; schedule(); }, 250);
      });
      box.appendChild(row);
    });
  }
  function dimChart() {
    const s = $("dims"); s.innerHTML = "";
    const W = 260, H = 70, N = 19, bw = W / N;
    s.setAttribute("viewBox", `0 0 ${W} ${H}`);
    for (let j = 0; j < N; j++) {
      const k = 2 * j, x = j * bw, dm = dimM(k), ds = dimS(k), u = 14;
      if (dm) s.appendChild(el("rect", { x: x + 2, y: H - 14 - dm * u, width: bw - 4, height: dm * u, class: "bar" + (k === K ? " on" : "") }));
      if (ds) s.appendChild(el("rect", { x: x + 2, y: H - 14 - ds * u, width: bw - 4, height: ds * u, class: "bar cusp" + (k === K ? " on" : "") }));
      s.appendChild(el("text", { x: x + bw / 2, y: H - 4 }, String(k)));
    }
  }
  function readout(T) {
    const B = basisOf(K), sh = shape(K);
    const cusp = Math.abs(coefs.reduce((s, c) => s + c, 0)) < 1e-12 * Math.max(1e-300, ...coefs.map(Math.abs));
    let html = `Weight k = ${K}: dim M<sub>k</sub> = ${dimM(K)}, dim S<sub>k</sub> = ${dimS(K)}<br>`;
    html += B.length ? `Basis: ${B.map(mono).join(", ")}<br>` : "";
    if (!T) { html += B.length ? "f = 0: choose some coefficients." : ""; $("ro").innerHTML = html; return; }
    const parts = [], tot = [];
    if (T.interior.length) { const n = T.interior.reduce((s, z) => s + z.mult, 0); parts.push(`${n} inside`); tot.push([n, 1]); }
    if (T.i) { parts.push(`${T.i} at i (counts ½ each)`); tot.push([T.i, 2]); }
    if (T.rho) { parts.push(`${T.rho} at ρ (counts ⅓ each)`); tot.push([T.rho, 3]); }
    if (T.inf) { parts.push(`${T.inf} at i∞`); tot.push([T.inf, 1]); }
    const num6 = tot.reduce((s, [n, d]) => s + (n * 6) / d, 0); // in sixths
    html += `${cusp ? "This is a <strong>cusp form</strong>: its constant term is 0.<br>" : "Constant term ≠ 0, so not a cusp form.<br>"}`;
    html += `Zeros in the keyhole: ${parts.join(", ")}<br>`;
    html += `N + ½N(i) + ⅓N(ρ) + N(i∞) = ${fr(num6, 6)} and k/12 = ${fr(K, 12)} ${Math.abs(num6 / 6 - K / 12) < 1e-9 ? "✓" : ""}`;
    T.interior.forEach((z) => { html += `<br><span style="color:var(--color-text-muted)">zero at τ = ${z.at[0].toFixed(4)} + ${z.at[1].toFixed(4)}i${z.mult > 1 ? " (×" + z.mult + ")" : ""}</span>`; });
    void sh;
    $("ro").innerHTML = html;
  }

  let pending = false, quick = false, qt = null;
  function schedule() {
    if (pending) return; pending = true;
    requestAnimationFrame(() => { pending = false; const T = zeroTally(K, coefs); render(); overlay(T); readout(T); dimChart(); });
  }
  function setK(k, cs) {
    K = k; $("kval").textContent = k; $("kslider").value = k;
    const B = basisOf(k);
    coefs = cs || B.map((_, i) => (i === 0 ? 1 : 0));
    buildCoefs(); schedule();
  }
  $("kslider").addEventListener("input", (e) => setK(Number(e.target.value)));
  $("cuspBtn").addEventListener("click", () => {
    const B = basisOf(K); if (B.length < 2) return;
    const s = coefs.slice(0, -1).reduce((a, c) => a + c, 0);
    coefs = coefs.map((c, i) => (i === B.length - 1 ? -s : c));
    if (coefs.every((c) => Math.abs(c) < 1e-12)) coefs = B.map((_, i) => (i === 0 ? 1 : i === B.length - 1 ? -1 : 0));
    buildCoefs(); schedule();
  });
  $("deltaBtn").addEventListener("click", () => setK(12, [1, -1]));
  $("randBtn").addEventListener("click", () => { const B = basisOf(K); coefs = B.map(() => Math.round((Math.random() * 2 - 1) * 100) / 100); buildCoefs(); schedule(); });
  $("resetBtn").addEventListener("click", () => setK(12, [1, -1]));
  $("themeToggle").addEventListener("click", () => {
    const c = document.documentElement.getAttribute("data-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", c === "dark" ? "light" : "dark");
  });
  const narrow = window.matchMedia("(max-width: 600px)");
  const setView = () => { VB = narrow.matches ? [-1, -2, 2, 2] : [-1.5, -2, 3, 2]; svg.setAttribute("viewBox", VB.join(" ")); schedule(); };
  narrow.addEventListener("change", setView);
  let rt = null;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(schedule, 150); });

  window.__cf = { dimM, dimS, basisOf, zeroTally, fval, setK, E46, solveJ, state: () => ({ K, coefs }) };
  setK(12, [1, -1]);
  setView();
})();
