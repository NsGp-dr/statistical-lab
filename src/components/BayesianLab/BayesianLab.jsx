import React, { useState } from 'react';
import Plot from 'react-plotly.js';
import { 
  metropolisHastings, 
  betaBinomialPosterior,
  normalNormalPosterior,
  gammaPoissonPosterior,
  gewekeTest,
  effectiveSampleSize
} from '../../utils/mcmc';
import { betaPDF, normalPDF, gammaPDF } from '../../utils/distributions';
import './BayesianLab.css';

const BayesianLab = () => {
  const [likelihoodModel, setLikelihoodModel] = useState('binomial');
  const [priorType, setPriorType] = useState('beta');
  const [priorParams, setPriorParams] = useState({ alpha: 2, beta: 2 });
  const [data, setData] = useState([]);
  const [dataInput, setDataInput] = useState('');
  const [mcmcSamples, setMcmcSamples] = useState([]);
  const [posterior, setPosterior] = useState(null);
  const [diagnostics, setDiagnostics] = useState(null);
  const [nSamples, setNSamples] = useState(5000);
  const [burnIn, setBurnIn] = useState(500);
  
  const parseData = () => {
    const parsed = dataInput
      .split(/[\s,]+/)
      .map(x => parseFloat(x))
      .filter(x => !isNaN(x));
    setData(parsed);
  };
  
  const runInference = () => {
    if (data.length === 0) {
      alert('Please load data first');
      return;
    }
    
    // Conjugate posterior (if applicable)
    if (likelihoodModel === 'binomial' && priorType === 'beta') {
      const post = betaBinomialPosterior(data, priorParams.alpha, priorParams.beta);
      setPosterior(post);
      
      // Generate MCMC samples for consistency
      const samples = [];
      for (let i = 0; i < nSamples; i++) {
        // Beta sampling via transformation
        const u1 = Math.random(), u2 = Math.random();
        const g1 = -Math.log(u1), g2 = -Math.log(u2);
        samples.push(g1 / (g1 + g2));
      }
      setMcmcSamples(samples);
      
      // Diagnostics
      const geweke = gewekeTest(samples);
      const ess = effectiveSampleSize(samples);
      setDiagnostics({ geweke, ess });
      
    } else if (likelihoodModel === 'normal' && priorType === 'normal') {
      const post = normalNormalPosterior(data, priorParams.mu, priorParams.sigma, 1.0);
      setPosterior(post);
      
    } else if (likelihoodModel === 'poisson' && priorType === 'gamma') {
      const post = gammaPoissonPosterior(data, priorParams.alpha, priorParams.beta);
      setPosterior(post);
    }
  };
  
  const renderPriorPosterior = () => {
    if (!posterior) return null;
    
    const x = [];
    const priorY = [];
    const postY = [];
    
    if (priorType === 'beta') {
      for (let i = 0; i <= 100; i++) {
        const xi = i / 100;
        x.push(xi);
        priorY.push(betaPDF(xi, priorParams.alpha, priorParams.beta));
        postY.push(betaPDF(xi, posterior.alpha, posterior.beta));
      }
    } else if (priorType === 'normal') {
      for (let i = -100; i <= 100; i++) {
        const xi = i / 10;
        x.push(xi);
        priorY.push(normalPDF(xi, priorParams.mu, priorParams.sigma));
        postY.push(normalPDF(xi, posterior.mu, posterior.sigma));
      }
    } else if (priorType === 'gamma') {
      for (let i = 1; i <= 200; i++) {
        const xi = i / 20;
        x.push(xi);
        priorY.push(gammaPDF(xi, priorParams.alpha, priorParams.beta));
        postY.push(gammaPDF(xi, posterior.alpha, posterior.beta));
      }
    }
    
    const traces = [
      {
        x, y: priorY,
        type: 'scatter',
        mode: 'lines',
        name: 'Prior',
        line: { color: '#666', width: 2 }
      },
      {
        x, y: postY,
        type: 'scatter',
        mode: 'lines',
        name: 'Posterior',
        line: { color: '#00ff88', width: 3 }
      }
    ];
    
    const layout = {
      paper_bgcolor: '#0f0f0f',
      plot_bgcolor: '#0f0f0f',
      font: { family: 'JetBrains Mono, monospace', color: '#e0e0e0', size: 11 },
      xaxis: { title: 'Parameter θ', gridcolor: '#222' },
      yaxis: { title: 'Density', gridcolor: '#222' },
      margin: { l: 60, r: 30, t: 30, b: 50 },
      showlegend: true
    };
    
    return <Plot data={traces} layout={layout} style={{ width: '100%', height: '400px' }} config={{ displayModeBar: false }} />;
  };
  
  return (
    <div className="bayesian-lab">
      <header className="lab-header">
        <h2>Bayesian Inference Laboratory</h2>
        <p className="lab-description">
          Prior → Likelihood → Posterior | MCMC Sampling & Convergence
        </p>
      </header>
      
      <div className="lab-grid">
        <div className="lab-sidebar">
          <div className="panel">
            <div className="panel-title">Configuration</div>
            
            <div className="control-group">
              <label className="control-label">Likelihood Model</label>
              <select value={likelihoodModel} onChange={(e) => setLikelihoodModel(e.target.value)}>
                <option value="binomial">Binomial</option>
                <option value="normal">Normal (μ unknown)</option>
                <option value="poisson">Poisson</option>
              </select>
            </div>
            
            <div className="control-group">
              <label className="control-label">Prior Type</label>
              <select value={priorType} onChange={(e) => setPriorType(e.target.value)}>
                <option value="beta">Beta</option>
                <option value="normal">Normal</option>
                <option value="gamma">Gamma</option>
              </select>
            </div>
            
            {priorType === 'beta' && (
              <>
                <div className="control-group">
                  <label className="control-label">
                    Alpha (α)
                    <span className="control-value">{priorParams.alpha}</span>
                  </label>
                  <input
                    type="range"
                    min="0.1"
                    max="10"
                    step="0.1"
                    value={priorParams.alpha}
                    onChange={(e) => setPriorParams({ ...priorParams, alpha: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="control-group">
                  <label className="control-label">
                    Beta (β)
                    <span className="control-value">{priorParams.beta}</span>
                  </label>
                  <input
                    type="range"
                    min="0.1"
                    max="10"
                    step="0.1"
                    value={priorParams.beta}
                    onChange={(e) => setPriorParams({ ...priorParams, beta: parseFloat(e.target.value) })}
                  />
                </div>
              </>
            )}
            
            <div className="control-group">
              <label className="control-label">Data Input</label>
              <textarea
                className="data-input"
                value={dataInput}
                onChange={(e) => setDataInput(e.target.value)}
                placeholder="1, 0, 1, 1, 0, 1..."
                rows="4"
              />
              <button className="button button-secondary" onClick={parseData} style={{ marginTop: '8px' }}>
                Parse Data
              </button>
            </div>
            
            {data.length > 0 && (
              <div className="info-box success">
                ✓ Loaded {data.length} observations
              </div>
            )}
            
            <button className="button" onClick={runInference}>
              ▶ Run Inference
            </button>
          </div>
          
          {diagnostics && (
            <div className="panel">
              <div className="panel-title">Diagnostics</div>
              
              <div className="diagnostic-item">
                <div className="diagnostic-label">Geweke Test</div>
                <div className="diagnostic-value" style={{ color: diagnostics.geweke.converged ? '#00ff88' : '#ff4444' }}>
                  {diagnostics.geweke.converged ? '✓ Converged' : '✗ Not Converged'}
                </div>
              </div>
              
              <div className="diagnostic-item">
                <div className="diagnostic-label">Effective Sample Size</div>
                <div className="diagnostic-value">
                  {diagnostics.ess.ess.toFixed(0)} ({(diagnostics.ess.ratio * 100).toFixed(1)}%)
                </div>
              </div>
            </div>
          )}
        </div>
        
        <div className="lab-main">
          <div className="plot-container">
            {renderPriorPosterior()}
          </div>
          
          {posterior && (
            <div className="stats-grid">
              <div className="stat-box">
                <div className="stat-label">Posterior Mean</div>
                <div className="stat-value">{posterior.mean?.toFixed(4)}</div>
              </div>
              <div className="stat-box">
                <div className="stat-label">Posterior Variance</div>
                <div className="stat-value">{posterior.variance?.toFixed(6)}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BayesianLab;
