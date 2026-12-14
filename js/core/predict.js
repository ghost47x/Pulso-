// Predictive maintenance maths. Pure functions, unit-tested in tests/predict.test.js.
//
// Remaining useful life (RUL): fit a straight line (least squares) through the
// recent health readings and see when it crosses the service threshold.
// Anomaly: compare the latest vibration with the machine's own recent average
// (z-score), which catches problems before the fixed safety limit is reached.

function linreg(xs, ys) {
  const n = xs.length;
  if (n < 2) return { slope: 0, intercept: ys[0] ?? 0, r2: 0 };
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  const slope = sxx ? sxy / sxx : 0;
  const r2 = sxx && syy ? (sxy * sxy) / (sxx * syy) : 0;
  return { slope, intercept: my - slope * mx, r2 };
}

function zscore(values) {
  if (values.length < 3) return 0;
  const hist = values.slice(0, -1), last = values[values.length - 1];
  const mean = hist.reduce((a, b) => a + b, 0) / hist.length;
  const sd = Math.sqrt(hist.reduce((a, b) => a + (b - mean) ** 2, 0) / hist.length);
  return sd ? (last - mean) / sd : 0;
}

// samples: [{ t: minutes, h: health }]. Returns days until health reaches `floor`.
// minPerDay = running minutes per day. Returns null when there is not enough data.
function predictRul(samples, floor, minPerDay) {
  if (samples.length < 6) return null;
  const fit = linreg(samples.map((s) => s.t), samples.map((s) => s.h));
  const now = samples[samples.length - 1];
  const perDay = -fit.slope * minPerDay; // health points lost per day
  if (perDay <= 0.01) return { days: Infinity, perDay: Math.max(0, perDay), r2: fit.r2, n: samples.length, hours: (now.t - samples[0].t) / 60 };
  const current = fit.intercept + fit.slope * now.t;
  return { days: Math.max(0, (current - floor) / perDay), perDay, r2: fit.r2, n: samples.length, hours: (now.t - samples[0].t) / 60 };
}

const riskOf = (days) => (days < 3 ? 'high' : days < 10 ? 'med' : 'low');

const Predict = { linreg, zscore, predictRul, riskOf };
if (typeof module === 'object') module.exports = Predict;
