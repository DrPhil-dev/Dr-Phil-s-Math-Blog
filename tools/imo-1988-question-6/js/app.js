(() => {

const $ = i => document.getElementById(i);
const NEAR = 10, FAR = 34;
const steps = [
  { h: 'The curve', c: 'Fix q. Every real solution of x² + y² = q(xy + 1) lies on this hyperbola. The question is when it passes through grid points.', q: 4, t: 100, R: NEAR },
  { h: 'The staircase', c: 'From a point on the upper branch, go across to the line y = x, then straight up to the curve. Each step obeys xₙ₋₁ + xₙ₊₁ = q·xₙ, so whole numbers stay whole.', q: 4, t: 100, R: NEAR },
  { h: 'Walk down', c: 'Start at (8, 30) with q = 4 and descend: (8, 30), (2, 8), (0, 2), (−2, 0). Every stop is a grid point.', q: 4, t: 100, R: FAR },
  { h: 'The gate', c: 'In the shaded corner x < 0 < y. For whole numbers there, x² + y² is positive but q(xy + 1) is zero or less. So no grid point lies strictly inside the red arc.', q: 4, t: 100, R: NEAR },
  { h: 'Nothing skips the gate', c: 'Move the start point. Wherever a staircase begins, it lands on the red arc.', q: 5, t: 45, R: NEAR },
  { h: 'So q is a square', c: 'A whole-number staircase must land on the arc but cannot land inside it. So it hits the ends, (−√q, 0) and (0, √q), and √q is whole. Try q = 4, 5 and 9.', q: 9, t: 100, R: FAR }
];
let s = 0, R = NEAR;

const f = (x, q) => (q * x + Math.sqrt((q * q - 4) * x * x + 4 * q)) / 2;
const g = (y, q) => (q * y - Math.sqrt((q * q - 4) * y * y + 4 * q)) / 2;
const n = v => { const r = Math.round(v * 100) / 100; return String(Math.abs(r) < 0.005 ? 0 : r).replace('-', '−'); };
const X = v => +(v * 290 / R).toFixed(1), Y = v => -X(v);
const line = (a, b, c, d, st) => `<path d="M${X(a)} ${Y(b)}L${X(c)} ${Y(d)}" ${st}/>`;
const path = (fn, a, b, st) => {
  let d = '';
  for (let i = 0; i <= 200; i++) { const p = fn(a + (b - a) * i / 200); d += (i ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1]); }
  return `<path d="${d}" fill="none" ${st}/>`;
};
const text = (x, y, a, str, col) => `<text x="${x}" y="${y}" text-anchor="${a}" fill="var(${col})">${str}</text>`;

function draw() {
  const q = +$('q').value, rq = Math.sqrt(q), sq = Number.isInteger(rq);
  const t = s ? +$('t').value : 100, end = t === 0 || t === 100;
  const x0 = t === 100 ? 0 : -rq * (1 - t / 100), xs = [x0];
  for (let v = x0; v < R * 1.05;) xs.push(v = f(v, q));
  for (let v = x0; v > -R * 1.05;) xs.unshift(v = g(v, q));

  let o = '<defs><clipPath id="cp"><rect x="-290" y="-290" width="580" height="580"/></clipPath></defs><g clip-path="url(#cp)">';
  if (s >= 3) o += '<rect x="-290" y="-290" width="290" height="290" fill="var(--ext-color)" fill-opacity=".12"/>';
  if (R === NEAR) for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) o += `<circle cx="${X(i)}" cy="${Y(j)}" r="1.8" fill="var(--color-text-faint)"/>`;
  const axis = 'stroke="var(--color-text-faint)" stroke-width="1.4"';
  o += line(-R, 0, R, 0, axis) + line(0, -R, 0, R, axis);
  if (s) o += line(-R, -R, R, R, 'stroke="var(--color-text-muted)" stroke-width="1.4" stroke-dasharray="6 6"');
  o += path(x => [f(x, q), x], -R, R, 'stroke="var(--color-text-faint)" stroke-width="2.4"');
  o += path(x => [x, f(x, q)], -R, R, 'stroke="var(--c-a)" stroke-width="4"');
  if (s >= 3) o += path(x => [x, f(x, q)], -rq, 0, 'stroke="var(--ext-color)" stroke-width="9" stroke-linecap="round"');
  const st = 'stroke="var(--c-b)" stroke-width="2.6"';
  if (s) for (let i = 0; i < xs.length - 1; i++) {
    o += line(xs[i], xs[i + 1], xs[i + 1], xs[i + 1], st);
    if (i < xs.length - 2) o += line(xs[i + 1], xs[i + 1], xs[i + 1], xs[i + 2], st);
  }
  o += '</g>';
  let labels = '';
  if (s || sq) for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1];
    if (Math.abs(a) > R || Math.abs(b) > R) continue;
    o += `<circle cx="${X(a)}" cy="${Y(b)}" r="8" fill="var(${end && sq ? '--pair-ac' : '--c-b'})" stroke="var(--color-bg)" stroke-width="2.5"/>`;
    const inGate = a >= -rq - 1e-9 && a <= 1e-9;
    if ((end || inGate) && Math.max(Math.abs(a), Math.abs(b)) >= (R === NEAR ? 0 : 5)) {
      const low = b <= 1e-9, tight = X(a) < -170;
      labels += tight ? text(Math.max(X(a), -238), Y(b) - 18, 'middle', `(${n(a)}, ${n(b)})`, '--color-text')
        : text(X(a) - (low ? 4 : 14), Y(b) - (low ? 16 : 5), 'end', `(${n(a)}, ${n(b)})`, '--color-text');
    }
  }
  const k = R === NEAR ? 5 : 15;
  for (const m of [k, 2 * k]) if (m < R) o += text(X(m), 26, 'middle', n(m), '--color-text-muted') + text(10, Y(-m) + 6, 'start', n(-m), '--color-text-muted');
  o += text(288, -10, 'end', 'x', '--color-text-muted') + text(-12, -276, 'end', 'y', '--color-text-muted');
  if (s) o += text(288, Y(R * .8) + 34, 'end', 'y = x', '--color-text-muted');
  if (s >= 3) o += text(-280, -268, 'start', 'x &lt; 0 &lt; y', '--ext-color');
  $('fig').innerHTML = o + labels;

  $('qo').textContent = q;
  $('startrow').style.visibility = s ? 'visible' : 'hidden';
  $('zoom').textContent = R === NEAR ? 'Zoom out' : 'Zoom in';
  $('seq').textContent = s ? '… ' + xs.filter(z => Math.abs(z) < 1000).map(n).join(', ') + ' …' : '';
  const m = !s ? (sq ? `q = ${q} is a perfect square, and the curve passes through grid points.` : `q = ${q} is not a perfect square, and the curve misses every grid point.`)
    : !end ? `This staircase lands inside the red arc at (${n(x0)}, ${n(f(x0, q))}), where x < 0 < y. So it contains no grid points.`
    : sq ? `√${q} = ${rq}, so this whole staircase is made of whole numbers.`
    : `√${q} ≈ ${rq.toFixed(3)} is not whole. This staircase misses the grid, and so does every other.`;
  $('ver').textContent = m;
  $('fig').setAttribute('aria-label', `Hyperbola for q = ${q}. ${m}`);
}
function go(k) {
  s = (k + steps.length) % steps.length;
  const d = steps[s];
  $('count').textContent = `(${s + 1} of ${steps.length})`;
  $('ttl').textContent = d.h; $('cap').textContent = d.c;
  $('q').value = d.q; $('t').value = d.t; R = d.R;
  $('next').textContent = s === steps.length - 1 ? 'Start again' : 'Next';
  draw();
}
$('back').onclick = () => { if (s) go(s - 1); };
$('next').onclick = () => go(s + 1);
$('q').oninput = $('t').oninput = draw;
$('zoom').onclick = () => { R = R === NEAR ? FAR : NEAR; draw(); };
go(0);

})();
