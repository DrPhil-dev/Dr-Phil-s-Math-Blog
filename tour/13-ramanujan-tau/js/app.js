(function () {
  "use strict";
  const N = 3000;                       // tau(n) is computed exactly for n = 1 .. N
  const $ = (id) => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";

  // ---------- tau(n) exactly, the thesis's way (Theorem 4.9.1 and Section 4.9.2) ----------
  // E4 = 1 + 240 sum sigma3(n) q^n,  E6 = 1 - 504 sum sigma5(n) q^n,
  // Delta/(2 pi)^12 = (E4^3 - E6^2)/1728 = sum tau(n) q^n.  BigInt keeps every digit.
  function tauTable(M) {
    const s3 = new Array(M + 1).fill(0n), s5 = new Array(M + 1).fill(0n);
    for (let d = 1; d <= M; d++) {
      const b = BigInt(d), d3 = b * b * b, d5 = d3 * b * b;
      for (let m = d; m <= M; m += d) { s3[m] += d3; s5[m] += d5; }
    }
    const E4 = s3.map((v, i) => (i ? 240n * v : 1n));
    const E6 = s5.map((v, i) => (i ? -504n * v : 1n));
    const sq = (a) => {
      const c = new Array(M + 1).fill(0n);
      for (let i = 0; 2 * i <= M; i++) {
        c[2 * i] += a[i] * a[i];
        const t = 2n * a[i];
        for (let j = i + 1; i + j <= M; j++) c[i + j] += t * a[j];
      }
      return c;
    };
    const mul = (a, b) => {
      const c = new Array(M + 1).fill(0n);
      for (let i = 0; i <= M; i++) { const ai = a[i]; if (!ai) continue; for (let j = 0; i + j <= M; j++) c[i + j] += ai * b[j]; }
      return c;
    };
    const E43 = mul(sq(E4), E4), E62 = sq(E6);
    const tau = [0n], notDivisible = [];
    for (let n = 1; n <= M; n++) {
      const d = E43[n] - E62[n];
      if (d % 1728n !== 0n) notDivisible.push(n);
      tau.push(d / 1728n);
    }
    return { tau, notDivisible, constant: E43[0] - E62[0] };
  }

  const T = tauTable(N);
  const tau = (n) => T.tau[n];

  // ---------- small number theory ----------
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
  const PRIMES = []; for (let p = 2; p <= N; p++) if (isPrime(p)) PRIMES.push(p);
  function factor(n) { const f = []; for (let p = 2; p * p <= n; p++) { let e = 0; while (n % p === 0) { n /= p; e++; } if (e) f.push([p, e]); } if (n > 1) f.push([n, 1]); return f; }
  const SUP = { 0: "\u2070", 1: "\u00b9", 2: "\u00b2", 3: "\u00b3", 4: "\u2074", 5: "\u2075", 6: "\u2076", 7: "\u2077", 8: "\u2078", 9: "\u2079" };
  const sup = (k) => String(k).split("").map((c) => SUP[c]).join("");
  const facStr = (n) => (n === 1 ? "1" : factor(n).map(([p, e]) => (e > 1 ? p + sup(e) : String(p))).join(" \u00d7 "));
  const fmt = (b) => { const s = (b < 0n ? -b : b).toLocaleString("en-AU"); return (b < 0n ? "\u2212" : "") + s; };
  const norm = (p) => Number(tau(p)) / (2 * Math.pow(p, 5.5));    // tau(p)/(2 p^(11/2)); Observation 3 says |.| <= 1

  // ---------- the chart (Observation 3) ----------
  const svg = $("chart");
  const W = 900, H = 600, L = 70, R = 25, TOP = 50, BOT = 60;
  const X = (p) => L + (p / N) * (W - L - R);
  const Y = (v) => TOP + ((1.25 - v) / 2.5) * (H - TOP - BOT);
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; };
  let selP = 11;
  function drawChart() {
    svg.textContent = "";
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    el("rect", { x: L, y: Y(1), width: W - L - R, height: Y(-1) - Y(1), class: "ch-band" });
    for (const v of [-1, -0.5, 0, 0.5, 1]) {
      el("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: Math.abs(v) === 1 ? "ch-edge" : "ch-grid" });
      const t = el("text", { x: L - 10, y: Y(v) + 4, "text-anchor": "end", class: "ch-tick" }); t.textContent = (v < 0 ? "\u2212" : "") + Math.abs(v);
    }
    el("line", { x1: L, x2: L, y1: TOP, y2: H - BOT, class: "ch-axis" });
    el("line", { x1: L, x2: W - R, y1: H - BOT, y2: H - BOT, class: "ch-axis" });
    for (let p = 0; p <= N; p += 500) { const t = el("text", { x: X(p), y: H - BOT + 22, "text-anchor": "middle", class: "ch-tick" }); t.textContent = p; }
    const xl = el("text", { x: (L + W - R) / 2, y: H - 14, "text-anchor": "middle", class: "ch-tick" }); xl.textContent = "prime p";
    const tt = el("text", { x: L, y: 28, class: "ch-title" });
    tt.appendChild(document.createTextNode("\u03c4(p) \u00f7 2p"));
    const ts = el("tspan", { dy: -7, "font-size": "11px" }, tt); ts.textContent = "11/2";
    const tr = el("tspan", { dy: 7 }, tt); tr.textContent = " for every prime p up to " + N;
    const nt = el("text", { x: W - R - 6, y: Y(1) - 8, "text-anchor": "end", class: "ch-note" }); nt.textContent = "Ramanujan's bound: every dot stays between the dashed lines";
    for (const p of PRIMES) el("circle", { cx: X(p), cy: Y(norm(p)), r: 3.2, class: "ch-dot" });
    const v = norm(selP);
    el("circle", { cx: X(selP), cy: Y(v), r: 7, class: "ch-sel" });
    const lab = el("text", { x: Math.min(X(selP) + 11, W - 190), y: Y(v) + (v > 0.85 ? 22 : -10), class: "ch-sel-lab" });
    lab.textContent = "p = " + selP + ": " + (v < 0 ? "\u2212" : "") + Math.abs(v).toFixed(3);
  }
  function pickFromEvent(ev) {
    const r = svg.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * W, py = ((ev.clientY - r.top) / r.height) * H;
    let best = null, bd = Infinity;
    for (const p of PRIMES) { const d = Math.hypot(X(p) - px, (Y(norm(p)) - py) * 0.6); if (d < bd) { bd = d; best = p; } }
    if (best) { selP = best; drawChart(); showObs3(); setN(best); }
  }
  svg.addEventListener("pointerdown", (e) => { svg.setPointerCapture(e.pointerId); pickFromEvent(e); });
  svg.addEventListener("pointermove", (e) => { if (e.buttons) pickFromEvent(e); });

  const sci = (x) => { const [m, e] = x.toExponential(4).split("e+"); return m + " \u00d7 10<sup>" + e + "</sup>"; };
  function showObs3() {
    let worst = 0, at = 2;
    for (const p of PRIMES) { const a = Math.abs(norm(p)); if (a > worst) { worst = a; at = p; } }
    const v = norm(selP);
    $("ro3").innerHTML =
      `p = ${selP}: \u03c4(p) = ${fmt(tau(selP))}<br>2p<sup>11/2</sup> \u2248 ${sci(2 * Math.pow(selP, 5.5))}<br>` +
      `ratio = ${(v < 0 ? "\u2212" : "") + Math.abs(v).toFixed(4)} <span class="${Math.abs(v) <= 1 ? "ok" : "no"}">${Math.abs(v) <= 1 ? "\u2713 within the bound" : "\u2717 outside"}</span><br>` +
      `All ${PRIMES.length} primes up to ${N}: largest ratio ${worst.toFixed(4)} (at p = ${at})`;
  }

  // ---------- look up tau(n) ----------
  let curN = 6;
  function setN(n) {
    n = Math.max(1, Math.min(N, Math.round(Number(n) || 1)));
    curN = n; $("nIn").value = n;
    let zeros = 0; for (let k = 1; k <= N; k++) if (tau(k) === 0n) zeros++;
    $("ro1").innerHTML =
      `n = ${n} = ${facStr(n)}${isPrime(n) ? " (prime)" : ""}<br>\u03c4(${n}) = <span class="big">${fmt(tau(n))}</span><br>` +
      `<span class="${T.notDivisible.length ? "no" : "ok"}">${T.notDivisible.length ? "\u2717" : "\u2713"}</span> every coefficient of E\u2084\u00b3 \u2212 E\u2086\u00b2 up to q<sup>${N}</sup> divides by 1728, so each \u03c4(n) is a whole number<br>` +
      `<span class="${zeros ? "no" : "ok"}">${zeros ? "\u2717" : "\u2713"}</span> ${zeros ? zeros + " values" : "no value"} of \u03c4(n) up to ${N} is zero (Lehmer's question)`;
  }
  $("nIn").addEventListener("change", (e) => setN(e.target.value));
  $("nDown").addEventListener("click", () => setN(curN - 1));
  $("nUp").addEventListener("click", () => setN(curN + 1));

  // ---------- Observation 1: tau(mn) = tau(m) tau(n) when gcd(m, n) = 1 ----------
  let pm = 2, pn = 3;
  function showObs1() {
    const m = pm, n = pn, g = gcd(m, n), prod = tau(m) * tau(n), t = tau(m * n), same = prod === t;
    let html =
      `gcd(${m}, ${n}) = ${g}${g === 1 ? " (no common factor)" : ""}<br>` +
      `\u03c4(${m})\u03c4(${n}) = ${fmt(tau(m))} \u00d7 ${fmt(tau(n))}<br>&nbsp;&nbsp;= <span class="big">${fmt(prod)}</span><br>` +
      `\u03c4(${m * n}) = <span class="big">${fmt(t)}</span><br>` +
      `<span class="${same ? "ok" : "no"}">${same ? "\u2713 equal" : "\u2717 not equal"}</span>`;
    if (g > 1) {
      // the corrected rule for any m, n (the hypothesis of Theorem 9.1.5 with 2k = 12)
      let s = 0n; const parts = [];
      for (let d = 1; d <= g; d++) if (g % d === 0) { s += BigInt(d) ** 11n * tau((m * n) / (d * d)); parts.push(d === 1 ? `\u03c4(${m * n})` : `${d}\u00b9\u00b9\u03c4(${(m * n) / (d * d)})`); }
      html += `<br><br>With a common factor, the full rule is<br>\u03c4(m)\u03c4(n) = ${parts.join(" + ")}<br>&nbsp;&nbsp;= <span class="big">${fmt(s)}</span> <span class="${s === prod ? "ok" : "no"}">${s === prod ? "\u2713" : "\u2717"}</span>`;
    }
    $("m1").value = m; $("n1").value = n;
    $("ro2").innerHTML = html;
  }
  function setPair(m, n) {
    m = Math.max(1, Math.round(Number(m) || 1)); n = Math.max(1, Math.round(Number(n) || 1));
    if (m * n > N) { $("ro2").innerHTML = `<span class="no">Keep m \u00d7 n at ${N} or less</span> (this page knows \u03c4 up to ${N}).`; return; }
    pm = m; pn = n; showObs1();
  }
  function randomPair(coprime) {
    for (let k = 0; k < 1000; k++) {
      const m = 2 + Math.floor(Math.random() * 53), n = 2 + Math.floor(Math.random() * (Math.floor(N / m) - 1));
      if (m * n <= N && (gcd(m, n) === 1) === coprime && m !== n) return setPair(m, n);
    }
  }
  $("m1").addEventListener("change", () => setPair($("m1").value, $("n1").value));
  $("n1").addEventListener("change", () => setPair($("m1").value, $("n1").value));
  $("coBtn").addEventListener("click", () => randomPair(true));
  $("shBtn").addEventListener("click", () => randomPair(false));

  // ---------- Observation 2: tau(p^(r+1)) = tau(p) tau(p^r) - p^11 tau(p^(r-1)) ----------
  let curP = 2;
  function showObs2() {
    document.querySelectorAll("#primeBtns .btn").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.p) === curP)));
    const p = BigInt(curP), p11 = p ** 11n;
    let rows = "", pr = 1, r = 0, allOk = true;
    const pw = []; while (pr <= N) { pw.push(pr); pr *= curP; }
    for (r = 0; r < pw.length; r++) {
      let pred = "", mark = "";
      if (r >= 2) {
        const v = tau(curP) * tau(pw[r - 1]) - p11 * tau(pw[r - 2]);
        const ok = v === tau(pw[r]); allOk = allOk && ok;
        pred = fmt(v); mark = `<span class="${ok ? "ok" : "no"}">${ok ? "\u2713" : "\u2717"}</span>`;
      } else pred = "start";
      rows += `<tr><td>${curP}${sup(r)}</td><td class="big">${fmt(tau(pw[r]))}</td><td class="big">${pred}</td><td>${mark}</td></tr>`;
    }
    $("ptab").innerHTML = `<tr><th>n</th><th>\u03c4(n)</th><th>from the rule</th><th></th></tr>` + rows;
    $("ro4").innerHTML = `Rule: \u03c4(${curP}\u02b3\u207a\u00b9) = \u03c4(${curP})\u03c4(${curP}\u02b3) \u2212 ${curP}\u00b9\u00b9\u03c4(${curP}\u02b3\u207b\u00b9), with ${curP}\u00b9\u00b9 = ${fmt(p11)}.<br>` +
      `<span class="${allOk ? "ok" : "no"}">${allOk ? "\u2713 every row agrees" : "\u2717 a row disagrees"}</span>`;
  }
  document.querySelectorAll("#primeBtns .btn").forEach((b) => b.addEventListener("click", () => { curP = Number(b.dataset.p); showObs2(); }));

  // ---------- reset, theme ----------
  function resetAll() { selP = 11; curP = 2; drawChart(); showObs3(); setN(6); setPair(2, 3); showObs2(); }
  $("resetBtn").addEventListener("click", resetAll);
  $("themeToggle").addEventListener("click", () => {
    const c = document.documentElement.getAttribute("data-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", c === "dark" ? "light" : "dark");
  });
  resetAll();

  // for testing
  window.__tau = { N, tau: (n) => tau(n).toString(), primes: PRIMES, notDivisible: T.notDivisible, constant: T.constant.toString(), norm };
})();
