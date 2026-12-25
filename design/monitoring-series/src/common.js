// Shared helpers for the monitoring style frames.
// Seeded value noise, film grain and a small SVG builder.
window.rng = function (seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
};
window.makeNoise = function (seed) {
  const r = rng(seed), P = new Float32Array(512 * 512);
  for (let i = 0; i < P.length; i++) P[i] = r();
  const sm = t => t * t * (3 - 2 * t);
  const at = (x, y) => P[((y & 511) << 9) | (x & 511)];
  const v = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  return (x, y, oct = 4) => {
    let f = 1, amp = 1, sum = 0, n = 0;
    for (let o = 0; o < oct; o++) { sum += v(x * f, y * f) * amp; n += amp; f *= 2; amp *= 0.5; }
    return sum / n;
  };
};
// Film grain + vignette overlay (call once per page).
window.addFinish = function ({ grain = 0.07, vignette = 0.55, tint = '0,0,0' } = {}) {
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:999';
  d.innerHTML = `
  <svg width="1080" height="1920" style="position:absolute;inset:0;mix-blend-mode:overlay;opacity:${grain * 6}">
    <filter id="gr"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 1.4 -0.2"/></filter>
    <rect width="100%" height="100%" filter="url(#gr)"/>
  </svg>
  <div style="position:absolute;inset:0;background:radial-gradient(ellipse 85% 70% at 50% 45%,rgba(${tint},0) 55%,rgba(${tint},${vignette}) 100%)"></div>`;
  document.body.appendChild(d);
};
// Contour helper: returns d3 contour paths of a field fn(x,y) over a w x h grid scaled by k.
window.contourPaths = function (fn, w, h, k, thresholds) {
  const vals = new Float64Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) vals[j * w + i] = fn(i * k, j * k);
  const cs = d3.contours().size([w, h]).smooth(true).thresholds(thresholds)(vals);
  const path = d3.geoPath(d3.geoIdentity().scale(k));
  return cs.map(c => ({ value: c.value, d: path(c) }));
};
