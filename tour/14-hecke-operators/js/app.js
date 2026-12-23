(function () {
  "use strict";
  const NMAX = 1500;          // coefficients of each form are kept exactly up to q^1500
  const NMAX_N = 12;          // largest n offered for T_n
  const CHECK = 100;          // T_n f is compared with f on every coefficient up to q^100
  const COMP_V = 10;          // composition checks use the coefficients up to q^10
  const $ = (id) => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";

  // ---------- exact q-series (BigInt) ----------
  function sigmaSeries(p, scale, c0) {
    const s = new Array(NMAX + 1).fill(0n);
    for (let d = 1; d <= NMAX; d++) { const dp = BigInt(d) ** BigInt(p); for (let m = d; m <= NMAX; m += d) s[m] += dp; }
    return s.map((v, i) => (i ? scale * v : c0));
  }
  function mul(a, b) {
    const c = new Array(NMAX + 1).fill(0n);
    for (let i = 0; i <= NMAX; i++) { const ai = a[i]; if (!ai) continue; for (let j = 0; i + j <= NMAX; j++) { const bj = b[j]; if (bj) c[i + j] += ai * bj; } }
    return c;
  }
  const E4 = sigmaSeries(3, 240n, 1n), E6 = sigmaSeries(5, -504n, 1n);
  const E4sq = mul(E4, E4), E43 = mul(E4sq, E4), E62 = mul(E6, E6);
  // Delta/(2 pi)^12 = (E4^3 - E6^2)/1728 = sum tau(n) q^n  (Theorem 4.9.1, Definition 7.2.1)
  const D = E43.map((v, i) => (v - E62[i]) / 1728n);
  const D2 = mul(D, D);
  const FORMS = {
    D: { label: "\u0394", k: 12, a: D, cusp: true, text: "\u0394, weight 12" },
    E43: { label: "E\u2084\u00b3", k: 12, a: E43, cusp: false, text: "E\u2084\u00b3, weight 12" },
    D2: { label: "\u0394\u00b2", k: 24, a: D2, cusp: true, text: "\u0394\u00b2, weight 24" },
  };

  // ---------- the Hecke operator on coefficients (Theorem 7.5.13) ----------
  // (T_n f) has coefficients a_n(v) = sum over d | gcd(v, n) of d^(k-1) a(n v / d^2)
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  function terms(n, v) { const g = v === 0 ? n : gcd(v, n), t = []; for (let d = 1; d <= g; d++) if (g % d === 0) t.push([d, (n * v) / (d * d)]); return t; }
  function heckeCoeff(a, k, n, v) { let s = 0n; for (const [d, j] of terms(n, v)) s += BigInt(d) ** BigInt(k - 1) * a[j]; return s; }
  function heckeSeries(a, k, n, len) { const out = []; for (let v = 0; v <= len; v++) out.push(heckeCoeff(a, k, n, v)); return out; }

  // ---------- formatting ----------
  const SUP = "\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079";
  const sup = (k) => String(k).split("").map((c) => SUP[+c]).join("");
  const minus = (s) => s.replace(/^-/, "\u2212");
  const full = (b) => minus((b < 0n ? "-" : "") + (b < 0n ? -b : b).toLocaleString("en-AU"));
  function compact(b) {
    const s = (b < 0n ? -b : b).toString(), neg = b < 0n ? "\u2212" : "";
    if (s.length <= 7) return neg + s;
    return neg + s[0] + "." + s[1] + "\u00d710" + sup(s.length - 1);
  }
  function ratioText(num, den) {
    if (den === 0n) return num === 0n ? "0/0" : "\u00f7 0";
    if (num % den === 0n) return compact(num / den);
    const x = Number(num) / Number(den);
    if (Math.abs(x) >= 1e5 || Math.abs(x) < 1e-3) { const [m, e] = x.toExponential(1).split("e"); return minus(m) + "\u00d710" + (e.startsWith("-") ? "\u207b" : "") + sup(e.replace(/[+-]/, "")); }
    return minus(x.toPrecision(4));
  }

  // ---------- state ----------
  let formId = "D", n = 2, selV = 2;
  const form = () => FORMS[formId];
  const firstV = () => (form().cusp ? 1 : 0);

  // eigen test: is T_n f a constant multiple of f, on every coefficient up to q^CHECK?
  function eigenTest(f, nn) {
    const a = f.a, an = heckeSeries(a, f.k, nn, CHECK);
    let v0 = -1; for (let v = 0; v <= CHECK; v++) if (a[v] !== 0n) { v0 = v; break; }
    let bad = -1;
    for (let v = 0; v <= CHECK; v++) if (an[v] * a[v0] !== a[v] * an[v0]) { bad = v; break; }
    return { an, v0, bad, lamNum: an[v0], lamDen: a[v0] };
  }

  // ---------- the picture ----------
  const svg = $("stage");
  let W = 900, H = 600;
  const el = (tag, attrs, parent, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; (parent || svg).appendChild(e); return e; };

  function draw() {
    const f = form(), a = f.a, k = f.k, ev = eigenTest(f, n);
    const narrow = svg.clientWidth > 0 && svg.clientWidth < 600;
    W = narrow ? 480 : 900; H = narrow ? 620 : 600;
    svg.textContent = ""; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const t = el("text", { x: 24, y: 34, class: "hk-title" });
    t.textContent = narrow ? `T${subscript(n)} acting on ${f.label}` : `T${subscript(n)} acting on ${f.label}: each new coefficient is built from old ones`;
    if (!narrow) el("text", { x: 24, y: 56, class: "hk-sub" }, null, n === 1 ? "T\u2081 is the identity: every coefficient maps to itself." :
      `new a(\u03bd) = \u03a3 d${sup(k - 1)} \u00d7 old a(${n}\u03bd/d\u00b2), over every d dividing both ${n} and \u03bd   (weight k = ${k})`);

    const targets = []; for (let v = firstV(); v <= (narrow ? 4 : 8); v++) targets.push(v);
    const srcSet = new Set(); targets.forEach((v) => terms(n, v).forEach(([, j]) => srcSet.add(j)));
    const srcs = [...srcSet].sort((x, y) => x - y);

    const L = narrow ? 92 : 120, R = narrow ? 8 : 20, span = W - L - R;
    const sw = Math.min(84, span / srcs.length - 6), tw = Math.min(84, span / targets.length - 8);
    const sx = (i) => L + (i + 0.5) * (span / srcs.length);
    const tx = (i) => L + (i + 0.5) * (span / targets.length);
    const SY = 120, TY = 390, BH = 44;

    el("text", { x: 20, y: SY + 18, class: "hk-row" }, null, "coefficients");
    el("text", { x: 20, y: SY + 34, class: "hk-row" }, null, "of " + f.label);
    el("text", { x: 20, y: TY + 18, class: "hk-row" }, null, "coefficients");
    el("text", { x: 20, y: TY + 34, class: "hk-row" }, null, "of T" + subscript(n) + f.label);
    el("text", { x: 20, y: TY + 84, class: "hk-row" }, null, "new \u00f7 old");

    // arrows first, so the boxes sit on top
    const arrows = [];
    targets.forEach((v, ti) => {
      terms(n, v).forEach(([d, j]) => {
        const x1 = sx(srcs.indexOf(j)), y1 = SY + BH, x2 = tx(ti), y2 = TY;
        const p = el("path", { d: `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`, class: "hk-arrow" + (d > 1 ? " d2" : "") });
        arrows.push({ p, v });
      });
    });
    srcs.forEach((j, i) => {
      const x = sx(i);
      el("rect", { x: x - sw / 2, y: SY, width: sw, height: BH, rx: 6, class: "hk-box src" });
      el("text", { x, y: SY - 7, "text-anchor": "middle", class: "hk-idx" }, null, "a(" + j + ")");
      el("text", { x, y: SY + 27, "text-anchor": "middle", class: "hk-val", style: "font-size:" + Math.min(12.5, sw / 6.2).toFixed(1) + "px" }, null, compact(a[j]));
    });
    targets.forEach((v, i) => {
      const x = tx(i), an = ev.an[v];
      const g = el("g", { tabindex: 0, role: "button", "aria-label": "coefficient " + v });
      el("rect", { x: x - tw / 2, y: TY, width: tw, height: BH, rx: 6, class: "hk-box out" + (v === selV ? " sel" : "") }, g);
      el("text", { x, y: TY + 27, "text-anchor": "middle", class: "hk-val" }, g, compact(an));
      el("text", { x, y: TY + BH + 16, "text-anchor": "middle", class: "hk-idx" }, null, "\u03bd = " + v);
      const ok = an * ev.lamDen === a[v] * ev.lamNum;
      el("text", { x, y: TY + 84, "text-anchor": "middle", class: "hk-ratio " + (ok ? "hk-ok" : "hk-no") }, null, ratioText(an, a[v]));
      g.addEventListener("click", () => { selV = v; draw(); });
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { selV = v; draw(); } });
    });
    arrows.forEach(({ p, v }) => { if (v === selV) p.classList.add("hi"); else p.classList.add("dim"); });

    const lg = narrow ? H - 92 : H - 40;
    el("line", { x1: 24, x2: 54, y1: lg, y2: lg, class: "hk-arrow" });
    el("text", { x: 60, y: lg + 4, class: "hk-legend" }, null, "d = 1: copies a(n\u03bd)");
    const l2x = narrow ? 24 : 250, l2y = narrow ? lg + 24 : lg;
    el("line", { x1: l2x, x2: l2x + 30, y1: l2y, y2: l2y, class: "hk-arrow d2" });
    el("text", { x: l2x + 36, y: l2y + 4, class: "hk-legend" }, null, "d > 1: adds d" + sup(k - 1) + " \u00d7 a(n\u03bd/d\u00b2)");
    el("text", { x: narrow ? 24 : 560, y: narrow ? lg + 48 : lg + 4, class: "hk-legend" }, null, "Tap a box in the lower row");
    const lam = ev.bad < 0 ? ratioText(ev.lamNum, ev.lamDen) : null;
    el("text", { x: 24, y: H - 14, class: "hk-ratio " + (ev.bad < 0 ? "hk-ok" : "hk-no") }, null,
      ev.bad < 0 ? `Every ratio is the same, ${lam}: T${subscript(n)}${f.label} = ${lam} \u00d7 ${f.label}` : `The ratios differ: T${subscript(n)}${f.label} is not a multiple of ${f.label}`);
    showCalc(ev); showEigen(ev);
  }
  function subscript(x) { return String(x).split("").map((c) => "\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089"[+c]).join(""); }

  function showCalc(ev) {
    const f = form(), a = f.a, k = f.k, v = selV, ts = terms(n, v);
    const parts = ts.map(([d, j]) => (d === 1 ? `a(${j})` : `${d}${sup(k - 1)}a(${j})`)).join(" + ");
    const nums = ts.map(([d, j]) => (d === 1 ? full(a[j]) : `${full(BigInt(d) ** BigInt(k - 1))} \u00d7 ${full(a[j])}`)).join("<br>&nbsp;&nbsp;+ ");
    const single = ts.length === 1;
    $("roCalc").innerHTML = `a${subscript(n)}(${v}) = ${parts}<br>${single ? "" : "&nbsp;&nbsp;= " + nums + "<br>"}&nbsp;&nbsp;= <span class="big">${full(ev.an[v])}</span><br>old a(${v}) = <span class="big">${full(a[v])}</span>`;
  }
  function showEigen(ev) {
    const f = form();
    let html;
    if (ev.bad < 0) {
      const lam = ratioText(ev.lamNum, ev.lamDen);
      html = `<span class="ok">\u2713 T${subscript(n)}${f.label} = ${lam} \u00d7 ${f.label}</span>, checked on every coefficient up to q<sup>${CHECK}</sup>.`;
      if (formId === "D") html += `<br>The multiplier is \u03c4(${n}) = ${full(D[n])}, the coefficient of q<sup>${n}</sup> in \u0394 itself.`;
    } else {
      const a = f.a, v = ev.bad;
      html = `<span class="no">\u2717 T${subscript(n)}${f.label} is not a multiple of ${f.label}.</span> The first mismatch is at q<sup>${v}</sup>: the ratio there differs from the ratio at q<sup>${ev.v0}</sup>.`;
      if (n === 1) html = "";
    }
    $("roEigen").innerHTML = html;
  }

  // ---------- composition: T_m T_n against T_mn (Theorems 7.6.2 and 7.6.5) ----------
  let cm = 2, cn = 3;
  function showComp() {
    const f = form(), a = f.a, k = f.k, m = cm, nn = cn;
    const inner = heckeSeries(a, k, nn, m * COMP_V);
    const lhs = heckeSeries(inner, k, m, COMP_V);
    const g = gcd(m, nn), rhs = new Array(COMP_V + 1).fill(0n), pieces = [];
    for (let d = 1; d <= g; d++) if (g % d === 0) {
      const s = heckeSeries(a, k, (m * nn) / (d * d), COMP_V), w = BigInt(d) ** BigInt(k - 1);
      for (let v = 0; v <= COMP_V; v++) rhs[v] += w * s[v];
      pieces.push(d === 1 ? `T${subscript((m * nn) / (d * d))}` : `${d}${sup(k - 1)}T${subscript((m * nn) / (d * d))}`);
    }
    const agree = lhs.every((x, i) => x === rhs[i]);
    const only = heckeSeries(a, k, m * nn, COMP_V), simple = lhs.every((x, i) => x === only[i]);
    const v1 = 1;
    let html = `gcd(${m}, ${nn}) = ${g}<br>T${subscript(m)}(T${subscript(nn)}${f.label}) = ${pieces.join(" + ")} applied to ${f.label}<br>` +
      `<span class="${agree ? "ok" : "no"}">${agree ? "\u2713" : "\u2717"} equal on every coefficient up to q<sup>${COMP_V}</sup></span><br>` +
      `q-coefficient of both sides: <span class="big">${full(lhs[v1])}</span>`;
    if (g > 1) html += `<br><br>Leaving out the extra term gives T${subscript(m * nn)}${f.label} alone, which is <span class="${simple ? "ok" : "no"}">${simple ? "equal" : "different"}</span>.`;
    else html += `<br><br>With no common factor this is simply T${subscript(m)}T${subscript(nn)} = T${subscript(m * nn)}.`;
    if (formId === "D") html += `<br>For \u0394 this is \u03c4(${m})\u03c4(${nn}) = ${pieces.map((p) => p.replace(/T([\u2080-\u2089]+)/, (s, x) => "\u03c4(" + x.split("").map((c) => "\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089".indexOf(c)).join("") + ")")).join(" + ")}.`;
    $("mC").value = m; $("nC").value = nn;
    $("roComp").innerHTML = html;
  }
  function setComp(m, nn) {
    m = Math.round(Number(m)) || 1; nn = Math.round(Number(nn)) || 1;
    m = Math.max(1, Math.min(NMAX_N, m)); nn = Math.max(1, Math.min(NMAX_N, nn));
    cm = m; cn = nn; showComp();
  }
  $("mC").addEventListener("change", () => setComp($("mC").value, $("nC").value));
  $("nC").addEventListener("change", () => setComp($("mC").value, $("nC").value));
  $("compCo").addEventListener("click", () => setComp(4, 3));
  $("compSh").addEventListener("click", () => setComp(2, 2));

  // ---------- controls ----------
  function setN(x) {
    n = Math.max(1, Math.min(NMAX_N, Math.round(Number(x)) || 1));
    $("nIn").value = n;
    document.querySelectorAll("#nBtns .btn").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.n) === n)));
    if (selV < firstV()) selV = firstV();
    draw();
  }
  function setForm(id) {
    formId = id;
    document.querySelectorAll("#formBtns .btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.f === id)));
    if (selV < firstV()) selV = firstV();
    draw(); showComp();
  }
  document.querySelectorAll("#formBtns .btn").forEach((b) => b.addEventListener("click", () => setForm(b.dataset.f)));
  document.querySelectorAll("#nBtns .btn").forEach((b) => b.addEventListener("click", () => setN(b.dataset.n)));
  $("nIn").addEventListener("change", (e) => setN(e.target.value));
  $("nDown").addEventListener("click", () => setN(n - 1));
  $("nUp").addEventListener("click", () => setN(n + 1));

  function resetAll() { selV = 2; cm = 2; cn = 3; setForm("D"); setN(2); showComp(); }
  $("resetBtn").addEventListener("click", resetAll);
  $("themeToggle").addEventListener("click", () => {
    const c = document.documentElement.getAttribute("data-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", c === "dark" ? "light" : "dark");
  });
  resetAll();
  let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(draw, 150); });

  // for testing
  window.__hecke = {
    coeffs: (id, len) => FORMS[id].a.slice(0, len + 1).map(String),
    hecke: (id, nn, len) => heckeSeries(FORMS[id].a, FORMS[id].k, nn, len).map(String),
    eigen: (id, nn) => { const e = eigenTest(FORMS[id], nn); return { bad: e.bad, lam: e.lamDen !== 0n && e.lamNum % e.lamDen === 0n ? String(e.lamNum / e.lamDen) : null }; },
  };
})();
