import * as math from 'mathjs';

// ============================================
// CONTINUOUS DISTRIBUTIONS
// ============================================

export const normalPDF = (x, mu = 0, sigma = 1) => {
  return (1 / (sigma * Math.sqrt(2 * Math.PI))) *
    Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));
};

export const normalCDF = (x, mu = 0, sigma = 1) => {
  return 0.5 * (1 + math.erf((x - mu) / (sigma * Math.sqrt(2))));
};

export const sampleNormal = (mu = 0, sigma = 1) => {
  // Box-Muller transform
  const u1 = Math.random();
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mu + sigma * z;
};

export const exponentialPDF = (x, lambda = 1) => {
  return x < 0 ? 0 : lambda * Math.exp(-lambda * x);
};

export const exponentialCDF = (x, lambda = 1) => {
  return x < 0 ? 0 : 1 - Math.exp(-lambda * x);
};

export const sampleExponential = (lambda = 1) => {
  return -Math.log(1 - Math.random()) / lambda;
};

export const gammaPDF = (x, alpha = 2, beta = 1) => {
  if (x <= 0) return 0;
  return (Math.pow(beta, alpha) / math.gamma(alpha)) *
    Math.pow(x, alpha - 1) * Math.exp(-beta * x);
};

export const gammaCD = (x, alpha = 2, beta = 1) => {
  if (x <= 0) return 0;
  // Incomplete gamma function (simplified)
  return math.gamma(alpha, beta * x) / math.gamma(alpha);
};

export const sampleGamma = (alpha = 2, beta = 1) => {
  // Marsaglia and Tsang method
  if (alpha < 1) {
    return sampleGamma(alpha + 1, beta) * Math.pow(Math.random(), 1 / alpha);
  }
  
  const d = alpha - 1/3;
  const c = 1 / Math.sqrt(9 * d);
  
  while (true) {
    let x, v;
    do {
      x = sampleNormal(0, 1);
      v = 1 + c * x;
    } while (v <= 0);
    
    v = v * v * v;
    const u = Math.random();
    
    if (u < 1 - 0.0331 * x * x * x * x) {
      return d * v / beta;
    }
    
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) {
      return d * v / beta;
    }
  }
};

export const betaPDF = (x, alpha = 2, beta = 2) => {
  if (x <= 0 || x >= 1) return 0;
  const B = math.gamma(alpha) * math.gamma(beta) / math.gamma(alpha + beta);
  return Math.pow(x, alpha - 1) * Math.pow(1 - x, beta - 1) / B;
};

export const sampleBeta = (alpha = 2, beta = 2) => {
  const ga = sampleGamma(alpha, 1);
  const gb = sampleGamma(beta, 1);
  return ga / (ga + gb);
};

export const lognormalPDF = (x, mu = 0, sigma = 1) => {
  if (x <= 0) return 0;
  return (1 / (x * sigma * Math.sqrt(2 * Math.PI))) *
    Math.exp(-Math.pow(Math.log(x) - mu, 2) / (2 * sigma * sigma));
};

export const sampleLognormal = (mu = 0, sigma = 1) => {
  return Math.exp(sampleNormal(mu, sigma));
};

export const cauchyPDF = (x, x0 = 0, gamma = 1) => {
  return 1 / (Math.PI * gamma * (1 + Math.pow((x - x0) / gamma, 2)));
};

export const sampleCauchy = (x0 = 0, gamma = 1) => {
  const u = Math.random();
  return x0 + gamma * Math.tan(Math.PI * (u - 0.5));
};

export const uniformPDF = (x, a = 0, b = 1) => {
  return (x >= a && x <= b) ? 1 / (b - a) : 0;
};

export const uniformCDF = (x, a = 0, b = 1) => {
  if (x < a) return 0;
  if (x > b) return 1;
  return (x - a) / (b - a);
};

export const sampleUniform = (a = 0, b = 1) => {
  return a + (b - a) * Math.random();
};

// ============================================
// DISCRETE DISTRIBUTIONS
// ============================================

export const poissonPMF = (k, lambda = 1) => {
  if (k < 0 || !Number.isInteger(k)) return 0;
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / math.factorial(k);
};

export const samplePoisson = (lambda = 1) => {
  // Knuth's algorithm
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  
  return k - 1;
};

export const binomialPMF = (k, n = 10, p = 0.5) => {
  if (k < 0 || k > n || !Number.isInteger(k)) return 0;
  const binom = math.combinations(n, k);
  return binom * Math.pow(p, k) * Math.pow(1 - p, n - k);
};

export const sampleBinomial = (n = 10, p = 0.5) => {
  let successes = 0;
  for (let i = 0; i < n; i++) {
    if (Math.random() < p) successes++;
  }
  return successes;
};

export const negativeBinomialPMF = (k, r = 5, p = 0.5) => {
  if (k < 0 || !Number.isInteger(k)) return 0;
  const binom = math.combinations(k + r - 1, k);
  return binom * Math.pow(1 - p, r) * Math.pow(p, k);
};

export const sampleNegativeBinomial = (r = 5, p = 0.5) => {
  let failures = 0;
  let successes = 0;
  
  while (successes < r) {
    if (Math.random() < 1 - p) {
      successes++;
    } else {
      failures++;
    }
  }
  
  return failures;
};

// ============================================
// DISTRIBUTION METADATA
// ============================================

export const distributions = {
  normal: {
    name: 'Normal',
    type: 'continuous',
    pdf: normalPDF,
    cdf: normalCDF,
    sample: sampleNormal,
    params: [
      { name: 'μ (mean)', key: 'mu', min: -5, max: 5, default: 0, step: 0.1 },
      { name: 'σ (std)', key: 'sigma', min: 0.1, max: 5, default: 1, step: 0.1 }
    ],
    support: { min: -Infinity, max: Infinity }
  },
  exponential: {
    name: 'Exponential',
    type: 'continuous',
    pdf: exponentialPDF,
    cdf: exponentialCDF,
    sample: sampleExponential,
    params: [
      { name: 'λ (rate)', key: 'lambda', min: 0.1, max: 5, default: 1, step: 0.1 }
    ],
    support: { min: 0, max: Infinity }
  },
  gamma: {
    name: 'Gamma',
    type: 'continuous',
    pdf: gammaPDF,
    cdf: gammaCD,
    sample: sampleGamma,
    params: [
      { name: 'α (shape)', key: 'alpha', min: 0.1, max: 10, default: 2, step: 0.1 },
      { name: 'β (rate)', key: 'beta', min: 0.1, max: 5, default: 1, step: 0.1 }
    ],
    support: { min: 0, max: Infinity }
  },
  beta: {
    name: 'Beta',
    type: 'continuous',
    pdf: betaPDF,
    sample: sampleBeta,
    params: [
      { name: 'α', key: 'alpha', min: 0.1, max: 10, default: 2, step: 0.1 },
      { name: 'β', key: 'beta', min: 0.1, max: 10, default: 2, step: 0.1 }
    ],
    support: { min: 0, max: 1 }
  },
  lognormal: {
    name: 'Log-Normal',
    type: 'continuous',
    pdf: lognormalPDF,
    sample: sampleLognormal,
    params: [
      { name: 'μ', key: 'mu', min: -2, max: 2, default: 0, step: 0.1 },
      { name: 'σ', key: 'sigma', min: 0.1, max: 2, default: 1, step: 0.1 }
    ],
    support: { min: 0, max: Infinity }
  },
  cauchy: {
    name: 'Cauchy',
    type: 'continuous',
    pdf: cauchyPDF,
    sample: sampleCauchy,
    params: [
      { name: 'x₀ (location)', key: 'x0', min: -5, max: 5, default: 0, step: 0.1 },
      { name: 'γ (scale)', key: 'gamma', min: 0.1, max: 5, default: 1, step: 0.1 }
    ],
    support: { min: -Infinity, max: Infinity }
  },
  uniform: {
    name: 'Uniform',
    type: 'continuous',
    pdf: uniformPDF,
    cdf: uniformCDF,
    sample: sampleUniform,
    params: [
      { name: 'a (min)', key: 'a', min: -5, max: 4.5, default: 0, step: 0.1 },
      { name: 'b (max)', key: 'b', min: -4.5, max: 5, default: 1, step: 0.1 }
    ],
    support: { min: 'a', max: 'b' }
  },
  poisson: {
    name: 'Poisson',
    type: 'discrete',
    pmf: poissonPMF,
    sample: samplePoisson,
    params: [
      { name: 'λ (rate)', key: 'lambda', min: 0.1, max: 20, default: 3, step: 0.5 }
    ],
    support: { min: 0, max: Infinity }
  },
  binomial: {
    name: 'Binomial',
    type: 'discrete',
    pmf: binomialPMF,
    sample: sampleBinomial,
    params: [
      { name: 'n (trials)', key: 'n', min: 1, max: 50, default: 10, step: 1 },
      { name: 'p (prob)', key: 'p', min: 0, max: 1, default: 0.5, step: 0.05 }
    ],
    support: { min: 0, max: 'n' }
  },
  negativeBinomial: {
    name: 'Negative Binomial',
    type: 'discrete',
    pmf: negativeBinomialPMF,
    sample: sampleNegativeBinomial,
    params: [
      { name: 'r (successes)', key: 'r', min: 1, max: 20, default: 5, step: 1 },
      { name: 'p (prob)', key: 'p', min: 0, max: 1, default: 0.5, step: 0.05 }
    ],
    support: { min: 0, max: Infinity }
  }
};
