import * as math from 'mathjs';

// ============================================
// DESCRIPTIVE STATISTICS
// ============================================

export const mean = (data) => {
  if (data.length === 0) return 0;
  return data.reduce((sum, x) => sum + x, 0) / data.length;
};

export const variance = (data, sample = true) => {
  if (data.length === 0) return 0;
  const m = mean(data);
  const divisor = sample ? data.length - 1 : data.length;
  return data.reduce((sum, x) => sum + Math.pow(x - m, 2), 0) / divisor;
};

export const standardDeviation = (data, sample = true) => {
  return Math.sqrt(variance(data, sample));
};

export const median = (data) => {
  if (data.length === 0) return 0;
  const sorted = [...data].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
};

export const quantile = (data, q) => {
  if (data.length === 0) return 0;
  const sorted = [...data].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
};

export const skewness = (data) => {
  if (data.length < 3) return 0;
  const m = mean(data);
  const s = standardDeviation(data);
  const n = data.length;
  
  const m3 = data.reduce((sum, x) => sum + Math.pow((x - m) / s, 3), 0) / n;
  return m3 * Math.sqrt(n * (n - 1)) / (n - 2);
};

export const kurtosis = (data) => {
  if (data.length < 4) return 0;
  const m = mean(data);
  const s = standardDeviation(data);
  const n = data.length;
  
  const m4 = data.reduce((sum, x) => sum + Math.pow((x - m) / s, 4), 0) / n;
  return ((n + 1) * m4 - 3 * (n - 1)) * (n - 1) / ((n - 2) * (n - 3));
};

export const mode = (data) => {
  if (data.length === 0) return null;
  
  const frequency = {};
  let maxFreq = 0;
  let modes = [];
  
  for (const value of data) {
    frequency[value] = (frequency[value] || 0) + 1;
    if (frequency[value] > maxFreq) {
      maxFreq = frequency[value];
      modes = [value];
    } else if (frequency[value] === maxFreq && !modes.includes(value)) {
      modes.push(value);
    }
  }
  
  return modes.length === data.length ? null : modes[0];
};

export const covariance = (x, y) => {
  if (x.length !== y.length || x.length === 0) return 0;
  const mx = mean(x);
  const my = mean(y);
  return x.reduce((sum, xi, i) => sum + (xi - mx) * (y[i] - my), 0) / (x.length - 1);
};

export const correlation = (x, y) => {
  const cov = covariance(x, y);
  const sx = standardDeviation(x);
  const sy = standardDeviation(y);
  return cov / (sx * sy);
};

// ============================================
// HYPOTHESIS TESTING
// ============================================

export const kolmogorovSmirnovTest = (data, cdf) => {
  const n = data.length;
  const sorted = [...data].sort((a, b) => a - b);
  
  let dPlus = 0;
  let dMinus = 0;
  
  for (let i = 0; i < n; i++) {
    const empiricalCDF = (i + 1) / n;
    const theoreticalCDF = cdf(sorted[i]);
    
    dPlus = Math.max(dPlus, empiricalCDF - theoreticalCDF);
    dMinus = Math.max(dMinus, theoreticalCDF - (i / n));
  }
  
  const D = Math.max(dPlus, dMinus);
  
  // Critical value approximation for α = 0.05
  const criticalValue = 1.36 / Math.sqrt(n);
  
  return {
    statistic: D,
    criticalValue,
    reject: D > criticalValue,
    pValue: 1 - kolmogorovCDF(D * Math.sqrt(n))
  };
};

// Kolmogorov distribution CDF (approximation)
const kolmogorovCDF = (x) => {
  if (x <= 0) return 0;
  if (x >= 3) return 1;
  
  let sum = 0;
  for (let k = 1; k <= 100; k++) {
    sum += Math.pow(-1, k - 1) * Math.exp(-2 * k * k * x * x);
  }
  return 1 - 2 * sum;
};

export const chiSquareGoodnessOfFit = (observed, expected) => {
  if (observed.length !== expected.length) {
    throw new Error('Observed and expected arrays must have the same length');
  }
  
  const chi2 = observed.reduce((sum, o, i) => {
    const e = expected[i];
    return sum + (e > 0 ? Math.pow(o - e, 2) / e : 0);
  }, 0);
  
  const df = observed.length - 1;
  const criticalValue = chiSquareCritical(df, 0.05);
  
  return {
    statistic: chi2,
    degreesOfFreedom: df,
    criticalValue,
    reject: chi2 > criticalValue
  };
};

// Chi-square critical value (approximation)
const chiSquareCritical = (df, alpha) => {
  // Wilson-Hilferty approximation
  const z = 1.96; // For α = 0.05
  return df * Math.pow(1 - 2/(9*df) + z * Math.sqrt(2/(9*df)), 3);
};

// ============================================
// KERNEL DENSITY ESTIMATION
// ============================================

export const kernelDensityEstimation = (data, nPoints = 100) => {
  if (data.length === 0) return { x: [], y: [] };
  
  const min = Math.min(...data);
  const max = Math.max(...data);
  const bandwidth = silvermanBandwidth(data);
  
  const x = [];
  const y = [];
  
  for (let i = 0; i < nPoints; i++) {
    const xi = min + (max - min) * i / (nPoints - 1);
    x.push(xi);
    
    let density = 0;
    for (const sample of data) {
      density += gaussianKernel((xi - sample) / bandwidth);
    }
    y.push(density / (data.length * bandwidth));
  }
  
  return { x, y };
};

const gaussianKernel = (u) => {
  return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * u * u);
};

const silvermanBandwidth = (data) => {
  const sigma = standardDeviation(data);
  const n = data.length;
  return 1.06 * sigma * Math.pow(n, -0.2);
};

// ============================================
// AUTOCORRELATION
// ============================================

export const autocorrelation = (data, maxLag = null) => {
  const n = data.length;
  const lags = maxLag || Math.min(Math.floor(n / 4), 50);
  const m = mean(data);
  const variance = data.reduce((sum, x) => sum + Math.pow(x - m, 2), 0) / n;
  
  const acf = [];
  
  for (let lag = 0; lag < lags; lag++) {
    let sum = 0;
    for (let i = 0; i < n - lag; i++) {
      sum += (data[i] - m) * (data[i + lag] - m);
    }
    acf.push(sum / (n * variance));
  }
  
  return acf;
};

export const partialAutocorrelation = (data, maxLag = null) => {
  const acf = autocorrelation(data, maxLag);
  const pacf = [1]; // PACF at lag 0 is always 1
  
  for (let k = 1; k < acf.length; k++) {
    const phi = [];
    
    // Durbin-Levinson recursion
    let numerator = acf[k];
    for (let j = 0; j < k - 1; j++) {
      numerator -= phi[j] * acf[k - 1 - j];
    }
    
    let denominator = 1;
    for (let j = 0; j < k - 1; j++) {
      denominator -= phi[j] * acf[j + 1];
    }
    
    const phiKK = numerator / denominator;
    pacf.push(phiKK);
    
    // Update phi coefficients
    for (let j = 0; j < k - 1; j++) {
      phi[j] = phi[j] - phiKK * phi[k - 2 - j];
    }
    phi.push(phiKK);
  }
  
  return pacf;
};

// ============================================
// HISTOGRAM BINNING
// ============================================

export const histogram = (data, nBins = null) => {
  if (data.length === 0) return { bins: [], counts: [] };
  
  // Sturges' rule or Scott's rule
  const bins = nBins || Math.ceil(Math.log2(data.length) + 1);
  
  const min = Math.min(...data);
  const max = Math.max(...data);
  const binWidth = (max - min) / bins;
  
  const binEdges = [];
  const counts = new Array(bins).fill(0);
  
  for (let i = 0; i <= bins; i++) {
    binEdges.push(min + i * binWidth);
  }
  
  for (const value of data) {
    const binIndex = Math.min(Math.floor((value - min) / binWidth), bins - 1);
    counts[binIndex]++;
  }
  
  return { binEdges, counts, binWidth };
};
