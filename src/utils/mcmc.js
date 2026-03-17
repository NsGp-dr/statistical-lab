import { sampleNormal } from './distributions';

// ============================================
// METROPOLIS-HASTINGS ALGORITHM
// ============================================

export const metropolisHastings = (options) => {
  const {
    logLikelihood,
    logPrior,
    initialValue,
    nSamples,
    burnIn = 0,
    proposalStd = 0.1,
    thinning = 1
  } = options;
  
  const samples = [];
  const acceptanceRate = [];
  let current = initialValue;
  let currentLogProb = logLikelihood(current) + logPrior(current);
  let accepted = 0;
  
  for (let i = 0; i < nSamples + burnIn; i++) {
    // Propose new value
    const proposal = current + sampleNormal(0, proposalStd);
    const proposalLogProb = logLikelihood(proposal) + logPrior(proposal);
    
    // Acceptance ratio
    const logAlpha = proposalLogProb - currentLogProb;
    
    // Accept or reject
    if (Math.log(Math.random()) < logAlpha) {
      current = proposal;
      currentLogProb = proposalLogProb;
      accepted++;
    }
    
    // Store sample after burn-in and thinning
    if (i >= burnIn && (i - burnIn) % thinning === 0) {
      samples.push(current);
    }
    
    // Track acceptance rate every 100 iterations
    if (i > 0 && i % 100 === 0) {
      acceptanceRate.push(accepted / i);
    }
  }
  
  return {
    samples,
    acceptanceRate: accepted / (nSamples + burnIn),
    acceptanceHistory: acceptanceRate
  };
};

// ============================================
// GIBBS SAMPLER
// ============================================

export const gibbsSampler = (options) => {
  const {
    conditionals, // Array of conditional sampling functions
    initialValues,
    nSamples,
    burnIn = 0
  } = options;
  
  const nParams = initialValues.length;
  const chains = Array(nParams).fill(null).map(() => []);
  let current = [...initialValues];
  
  for (let i = 0; i < nSamples + burnIn; i++) {
    // Sample each parameter conditionally
    for (let j = 0; j < nParams; j++) {
      current[j] = conditionals[j](current);
    }
    
    // Store samples after burn-in
    if (i >= burnIn) {
      current.forEach((val, idx) => chains[idx].push(val));
    }
  }
  
  return { chains };
};

// ============================================
// HAMILTONIAN MONTE CARLO (Simplified)
// ============================================

export const hamiltonianMC = (options) => {
  const {
    logPosterior,
    gradLogPosterior,
    initialValue,
    nSamples,
    burnIn = 0,
    stepSize = 0.01,
    nLeapfrog = 10
  } = options;
  
  const samples = [];
  let current = initialValue;
  let accepted = 0;
  
  for (let i = 0; i < nSamples + burnIn; i++) {
    // Sample momentum
    const momentum = sampleNormal(0, 1);
    
    // Leapfrog integration
    let q = current;
    let p = momentum;
    
    p = p + 0.5 * stepSize * gradLogPosterior(q);
    
    for (let j = 0; j < nLeapfrog - 1; j++) {
      q = q + stepSize * p;
      p = p + stepSize * gradLogPosterior(q);
    }
    
    q = q + stepSize * p;
    p = p + 0.5 * stepSize * gradLogPosterior(q);
    
    // Metropolis acceptance
    const currentH = -logPosterior(current) + 0.5 * momentum * momentum;
    const proposalH = -logPosterior(q) + 0.5 * p * p;
    
    if (Math.log(Math.random()) < currentH - proposalH) {
      current = q;
      accepted++;
    }
    
    if (i >= burnIn) {
      samples.push(current);
    }
  }
  
  return {
    samples,
    acceptanceRate: accepted / (nSamples + burnIn)
  };
};

// ============================================
// CONVERGENCE DIAGNOSTICS
// ============================================

export const gewekeTest = (chain, first = 0.1, last = 0.5) => {
  const n = chain.length;
  const firstPart = chain.slice(0, Math.floor(n * first));
  const lastPart = chain.slice(Math.floor(n * (1 - last)));
  
  const mean1 = firstPart.reduce((sum, x) => sum + x, 0) / firstPart.length;
  const mean2 = lastPart.reduce((sum, x) => sum + x, 0) / lastPart.length;
  
  const var1 = firstPart.reduce((sum, x) => sum + Math.pow(x - mean1, 2), 0) / firstPart.length;
  const var2 = lastPart.reduce((sum, x) => sum + Math.pow(x - mean2, 2), 0) / lastPart.length;
  
  const z = (mean1 - mean2) / Math.sqrt(var1 / firstPart.length + var2 / lastPart.length);
  
  return {
    zScore: z,
    pValue: 2 * (1 - standardNormalCDF(Math.abs(z))),
    converged: Math.abs(z) < 1.96
  };
};

export const gelmanRubinDiagnostic = (chains) => {
  const m = chains.length; // Number of chains
  const n = chains[0].length; // Length of each chain
  
  // Calculate chain means
  const chainMeans = chains.map(chain => 
    chain.reduce((sum, x) => sum + x, 0) / n
  );
  
  // Overall mean
  const overallMean = chainMeans.reduce((sum, x) => sum + x, 0) / m;
  
  // Between-chain variance
  const B = (n / (m - 1)) * chainMeans.reduce((sum, mean) => 
    sum + Math.pow(mean - overallMean, 2), 0
  );
  
  // Within-chain variance
  const chainVars = chains.map((chain, i) => {
    const mean = chainMeans[i];
    return chain.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / (n - 1);
  });
  
  const W = chainVars.reduce((sum, v) => sum + v, 0) / m;
  
  // Variance estimate
  const varPlus = ((n - 1) / n) * W + (1 / n) * B;
  
  // R-hat statistic
  const rHat = Math.sqrt(varPlus / W);
  
  return {
    rHat,
    converged: rHat < 1.1
  };
};

export const effectiveSampleSize = (chain) => {
  const n = chain.length;
  const mean = chain.reduce((sum, x) => sum + x, 0) / n;
  const variance = chain.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / n;
  
  // Calculate autocorrelation
  let sumRho = 0;
  for (let lag = 1; lag < Math.min(n / 2, 100); lag++) {
    let sum = 0;
    for (let i = 0; i < n - lag; i++) {
      sum += (chain[i] - mean) * (chain[i + lag] - mean);
    }
    const rho = sum / ((n - lag) * variance);
    
    if (rho < 0.05) break; // Stop when autocorrelation becomes negligible
    sumRho += rho;
  }
  
  const ess = n / (1 + 2 * sumRho);
  
  return {
    ess,
    ratio: ess / n
  };
};

// ============================================
// HELPER FUNCTIONS
// ============================================

const standardNormalCDF = (x) => {
  return 0.5 * (1 + erf(x / Math.sqrt(2)));
};

const erf = (x) => {
  // Abramowitz and Stegun approximation
  const sign = x >= 0 ? 1 : -1;
  x = Math.abs(x);
  
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  
  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  
  return sign * y;
};

// ============================================
// CONJUGATE PRIORS
// ============================================

export const betaBinomialPosterior = (data, priorAlpha, priorBeta) => {
  const successes = data.filter(x => x === 1).length;
  const failures = data.length - successes;
  
  return {
    alpha: priorAlpha + successes,
    beta: priorBeta + failures,
    mean: (priorAlpha + successes) / (priorAlpha + priorBeta + data.length),
    variance: ((priorAlpha + successes) * (priorBeta + failures)) / 
              (Math.pow(priorAlpha + priorBeta + data.length, 2) * 
               (priorAlpha + priorBeta + data.length + 1))
  };
};

export const normalNormalPosterior = (data, priorMu, priorSigma, likelihoodSigma) => {
  const n = data.length;
  const dataMean = data.reduce((sum, x) => sum + x, 0) / n;
  
  const postVariance = 1 / (1 / (priorSigma ** 2) + n / (likelihoodSigma ** 2));
  const postMu = postVariance * (priorMu / (priorSigma ** 2) + 
                 n * dataMean / (likelihoodSigma ** 2));
  
  return {
    mu: postMu,
    sigma: Math.sqrt(postVariance),
    mean: postMu,
    variance: postVariance
  };
};

export const gammaPoissonPosterior = (data, priorAlpha, priorBeta) => {
  const sumData = data.reduce((sum, x) => sum + x, 0);
  const n = data.length;
  
  return {
    alpha: priorAlpha + sumData,
    beta: priorBeta + n,
    mean: (priorAlpha + sumData) / (priorBeta + n),
    variance: (priorAlpha + sumData) / Math.pow(priorBeta + n, 2)
  };
};
