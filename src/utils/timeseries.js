import { mean, variance, autocorrelation, partialAutocorrelation } from './stats';

// ============================================
// TIME SERIES DECOMPOSITION
// ============================================

export const movingAverage = (data, window) => {
  const result = [];
  
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - Math.floor(window / 2));
    const end = Math.min(data.length, i + Math.ceil(window / 2));
    const subset = data.slice(start, end);
    result.push(mean(subset));
  }
  
  return result;
};

export const detrend = (data, method = 'linear') => {
  const n = data.length;
  
  if (method === 'linear') {
    // Linear regression detrending
    const x = Array.from({ length: n }, (_, i) => i);
    const mx = mean(x);
    const my = mean(data);
    
    let numerator = 0;
    let denominator = 0;
    
    for (let i = 0; i < n; i++) {
      numerator += (x[i] - mx) * (data[i] - my);
      denominator += Math.pow(x[i] - mx, 2);
    }
    
    const slope = numerator / denominator;
    const intercept = my - slope * mx;
    
    return data.map((y, i) => y - (slope * i + intercept));
  } else if (method === 'diff') {
    // First difference
    return data.slice(1).map((y, i) => y - data[i]);
  }
  
  return data;
};

export const seasonalDecompose = (data, period) => {
  const n = data.length;
  const nCycles = Math.floor(n / period);
  
  // Calculate trend using moving average
  const trend = movingAverage(data, period);
  
  // Remove trend
  const detrended = data.map((y, i) => y - trend[i]);
  
  // Calculate seasonal component
  const seasonal = new Array(period).fill(0);
  const counts = new Array(period).fill(0);
  
  for (let i = 0; i < n; i++) {
    const seasonIdx = i % period;
    seasonal[seasonIdx] += detrended[i];
    counts[seasonIdx]++;
  }
  
  for (let i = 0; i < period; i++) {
    seasonal[i] /= counts[i];
  }
  
  // Center seasonal component
  const seasonalMean = mean(seasonal);
  const centeredSeasonal = seasonal.map(s => s - seasonalMean);
  
  // Extend seasonal to full length
  const fullSeasonal = data.map((_, i) => centeredSeasonal[i % period]);
  
  // Calculate residual
  const residual = data.map((y, i) => y - trend[i] - fullSeasonal[i]);
  
  return {
    trend,
    seasonal: fullSeasonal,
    residual,
    period
  };
};

// ============================================
// ARMA MODELING
// ============================================

export const fitAR = (data, p) => {
  // Yule-Walker equations for AR(p)
  const acf = autocorrelation(data, p + 1);
  const n = data.length;
  
  // Build Toeplitz matrix
  const R = [];
  for (let i = 0; i < p; i++) {
    R[i] = [];
    for (let j = 0; j < p; j++) {
      R[i][j] = acf[Math.abs(i - j)];
    }
  }
  
  // Right-hand side
  const r = acf.slice(1, p + 1);
  
  // Solve using Levinson-Durbin
  const phi = levinsonDurbin(R, r);
  
  // Estimate variance of innovation
  let sigma2 = variance(data);
  for (let i = 0; i < p; i++) {
    sigma2 *= (1 - phi[i] * acf[i + 1]);
  }
  
  return {
    coefficients: phi,
    order: p,
    sigma2,
    aic: 2 * p + n * Math.log(sigma2)
  };
};

export const predictAR = (data, model, nAhead = 1) => {
  const { coefficients, sigma2 } = model;
  const p = coefficients.length;
  const predictions = [];
  const confidenceIntervals = [];
  
  let history = [...data];
  
  for (let h = 0; h < nAhead; h++) {
    let pred = 0;
    for (let i = 0; i < p; i++) {
      pred += coefficients[i] * history[history.length - 1 - i];
    }
    
    predictions.push(pred);
    
    // Confidence interval (95%)
    const se = Math.sqrt(sigma2);
    confidenceIntervals.push({
      lower: pred - 1.96 * se,
      upper: pred + 1.96 * se
    });
    
    history.push(pred);
  }
  
  return { predictions, confidenceIntervals };
};

const levinsonDurbin = (R, r) => {
  const n = r.length;
  const phi = new Array(n);
  
  // Initialize
  phi[0] = r[0] / R[0][0];
  let error = R[0][0] * (1 - phi[0] * phi[0]);
  
  for (let k = 1; k < n; k++) {
    let lambda = r[k];
    for (let j = 0; j < k; j++) {
      lambda -= phi[j] * R[k][j];
    }
    
    phi[k] = lambda / error;
    
    // Update previous coefficients
    for (let j = 0; j < k; j++) {
      const temp = phi[j];
      phi[j] = temp - phi[k] * phi[k - 1 - j];
    }
    
    error *= (1 - phi[k] * phi[k]);
  }
  
  return phi;
};

// ============================================
// CHANGE POINT DETECTION
// ============================================

export const cumulativeSum = (data) => {
  const n = data.length;
  const m = mean(data);
  const s = Math.sqrt(variance(data));
  
  let cumSum = 0;
  const cusumPos = [];
  const cusumNeg = [];
  
  for (let i = 0; i < n; i++) {
    const standardized = (data[i] - m) / s;
    cumSum = Math.max(0, cumSum + standardized - 0.5);
    cusumPos.push(cumSum);
    
    cumSum = Math.min(0, cumSum + standardized + 0.5);
    cusumNeg.push(Math.abs(cumSum));
  }
  
  return { cusumPos, cusumNeg };
};

export const bayesianChangePoint = (data, prior = 1 / data.length) => {
  const n = data.length;
  const probabilities = new Array(n).fill(0);
  
  for (let t = 1; t < n - 1; t++) {
    const before = data.slice(0, t);
    const after = data.slice(t);
    
    const meanBefore = mean(before);
    const meanAfter = mean(after);
    const varBefore = variance(before);
    const varAfter = variance(after);
    
    // Log-likelihood ratio
    const llBefore = -0.5 * before.length * Math.log(varBefore);
    const llAfter = -0.5 * after.length * Math.log(varAfter);
    const llTotal = -0.5 * n * Math.log(variance(data));
    
    // Posterior probability
    probabilities[t] = Math.exp(llBefore + llAfter - llTotal + Math.log(prior));
  }
  
  // Normalize
  const sum = probabilities.reduce((a, b) => a + b, 0);
  const normalized = probabilities.map(p => p / sum);
  
  // Find most likely change point
  const maxProb = Math.max(...normalized);
  const changePoint = normalized.indexOf(maxProb);
  
  return {
    probabilities: normalized,
    changePoint,
    confidence: maxProb
  };
};

// ============================================
// STATIONARITY TESTS
// ============================================

export const augmentedDickeyFuller = (data, lags = null) => {
  const n = data.length;
  const p = lags || Math.floor(Math.pow(n - 1, 1/3));
  
  // First difference
  const diff = data.slice(1).map((y, i) => y - data[i]);
  
  // Lagged values
  const y = diff.slice(p);
  const laggedY = data.slice(p, -1);
  
  // Regression
  const X = [laggedY];
  for (let i = 1; i <= p; i++) {
    X.push(diff.slice(p - i, -i));
  }
  
  // OLS estimation (simplified)
  const beta = ordinaryLeastSquares(y, X);
  const testStatistic = beta[0] / (Math.sqrt(variance(y)) / Math.sqrt(n));
  
  // Critical values for ADF test (5% significance)
  const criticalValue = -2.86;
  
  return {
    statistic: testStatistic,
    criticalValue,
    isStationary: testStatistic < criticalValue,
    pValue: adfPValue(testStatistic, n)
  };
};

const ordinaryLeastSquares = (y, X) => {
  // Simplified OLS for time series
  const n = y.length;
  const k = X.length;
  
  const beta = new Array(k);
  
  for (let j = 0; j < k; j++) {
    let num = 0;
    let den = 0;
    
    for (let i = 0; i < n; i++) {
      num += X[j][i] * y[i];
      den += X[j][i] * X[j][i];
    }
    
    beta[j] = num / den;
  }
  
  return beta;
};

const adfPValue = (statistic, n) => {
  // MacKinnon approximation
  if (statistic > -1.5) return 0.99;
  if (statistic < -4) return 0.01;
  return 0.5; // Simplified
};

// ============================================
// SPECTRAL ANALYSIS
// ============================================

export const periodogram = (data) => {
  const n = data.length;
  const frequencies = [];
  const power = [];
  
  const m = mean(data);
  const centered = data.map(x => x - m);
  
  for (let k = 0; k <= Math.floor(n / 2); k++) {
    const freq = k / n;
    frequencies.push(freq);
    
    let real = 0;
    let imag = 0;
    
    for (let t = 0; t < n; t++) {
      const angle = 2 * Math.PI * k * t / n;
      real += centered[t] * Math.cos(angle);
      imag += centered[t] * Math.sin(angle);
    }
    
    power.push((real * real + imag * imag) / n);
  }
  
  return { frequencies, power };
};

export const findDominantFrequency = (data) => {
  const { frequencies, power } = periodogram(data);
  
  // Skip DC component (frequency 0)
  const maxPower = Math.max(...power.slice(1));
  const idx = power.indexOf(maxPower);
  
  return {
    frequency: frequencies[idx],
    period: 1 / frequencies[idx],
    power: maxPower
  };
};
