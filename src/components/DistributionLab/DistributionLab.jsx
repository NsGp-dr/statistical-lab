import React, { useState, useEffect } from 'react';
import Plot from 'react-plotly.js';
import { distributions } from '../../utils/distributions';
import { 
  mean, 
  variance, 
  standardDeviation, 
  skewness, 
  kurtosis,
  kolmogorovSmirnovTest,
  kernelDensityEstimation,
  histogram
} from '../../utils/stats';
import './DistributionLab.css';

const DistributionLab = () => {
  const [selectedDist, setSelectedDist] = useState('normal');
  const [params, setParams] = useState({ mu: 0, sigma: 1 });
  const [viewMode, setViewMode] = useState('pdf');
  const [sampleSize, setSampleSize] = useState(1000);
  const [samples, setSamples] = useState([]);
  const [compareDistributions, setCompareDistributions] = useState([]);
  const [stats, setStats] = useState({});
  
  const dist = distributions[selectedDist];
  
  // Generate theoretical distribution
  const generateTheoretical = () => {
    const points = 200;
    const x = [];
    const y = [];
    
    if (dist.type === 'continuous') {
      let min, max;
      
      if (dist.support.min === -Infinity) {
        min = params.mu !== undefined ? params.mu - 4 * (params.sigma || 1) : -10;
      } else if (typeof dist.support.min === 'string') {
        min = params[dist.support.min];
      } else {
        min = dist.support.min;
      }
      
      if (dist.support.max === Infinity) {
        max = params.mu !== undefined ? params.mu + 4 * (params.sigma || 1) : 10;
      } else if (typeof dist.support.max === 'string') {
        max = params[dist.support.max];
      } else {
        max = dist.support.max;
      }
      
      for (let i = 0; i < points; i++) {
        const xi = min + (max - min) * i / (points - 1);
        x.push(xi);
        
        if (viewMode === 'pdf' && dist.pdf) {
          y.push(dist.pdf(xi, ...Object.values(params)));
        } else if (viewMode === 'cdf' && dist.cdf) {
          y.push(dist.cdf(xi, ...Object.values(params)));
        }
      }
    } else {
      // Discrete distribution
      const maxK = params.n !== undefined ? params.n : 30;
      
      for (let k = 0; k <= maxK; k++) {
        x.push(k);
        y.push(dist.pmf(k, ...Object.values(params)));
      }
    }
    
    return { x, y };
  };
  
  // Generate samples
  const generateSamples = () => {
    const newSamples = [];
    for (let i = 0; i < sampleSize; i++) {
      newSamples.push(dist.sample(...Object.values(params)));
    }
    setSamples(newSamples);
    
    // Calculate statistics
    calculateStats(newSamples);
  };
  
  const calculateStats = (data) => {
    if (data.length === 0) return;
    
    const newStats = {
      mean: mean(data),
      variance: variance(data),
      std: standardDeviation(data),
      skewness: skewness(data),
      kurtosis: kurtosis(data)
    };
    
    // KS test if CDF is available
    if (dist.cdf && dist.type === 'continuous') {
      const ksTest = kolmogorovSmirnovTest(
        data,
        (x) => dist.cdf(x, ...Object.values(params))
      );
      newStats.ksTest = ksTest;
    }
    
    setStats(newStats);
  };
  
  // Auto-generate samples when parameters change
  useEffect(() => {
    if (samples.length > 0) {
      generateSamples();
    }
  }, [selectedDist, params]);
  
  const handleParamChange = (paramKey, value) => {
    setParams(prev => ({
      ...prev,
      [paramKey]: parseFloat(value)
    }));
  };
  
  const handleDistChange = (distKey) => {
    setSelectedDist(distKey);
    const newDist = distributions[distKey];
    const defaultParams = {};
    newDist.params.forEach(p => {
      defaultParams[p.key] = p.default;
    });
    setParams(defaultParams);
  };
  
  const addToComparison = () => {
    const newDist = {
      key: selectedDist,
      name: dist.name,
      params: { ...params },
      color: `hsl(${Math.random() * 360}, 70%, 60%)`
    };
    setCompareDistributions(prev => [...prev, newDist]);
  };
  
  const removeFromComparison = (index) => {
    setCompareDistributions(prev => prev.filter((_, i) => i !== index));
  };
  
  // Render plots
  const renderPlot = () => {
    const theoretical = generateTheoretical();
    
    const traces = [];
    
    if (viewMode === 'compare') {
      // Compare mode
      compareDistributions.forEach(compDist => {
        const d = distributions[compDist.key];
        const points = 200;
        const x = [];
        const y = [];
        
        if (d.type === 'continuous') {
          let min = -10, max = 10;
          
          for (let i = 0; i < points; i++) {
            const xi = min + (max - min) * i / (points - 1);
            x.push(xi);
            y.push(d.pdf(xi, ...Object.values(compDist.params)));
          }
        }
        
        traces.push({
          x, y,
          type: 'scatter',
          mode: 'lines',
          name: `${compDist.name}(${Object.values(compDist.params).map(v => v.toFixed(2)).join(',')})`,
          line: { color: compDist.color, width: 2 }
        });
      });
      
    } else if (viewMode === 'pdf' || viewMode === 'cdf') {
      // Theoretical
      traces.push({
        x: theoretical.x,
        y: theoretical.y,
        type: dist.type === 'discrete' ? 'bar' : 'scatter',
        mode: 'lines',
        name: 'Theoretical',
        line: { color: '#00ff88', width: 3 },
        marker: { color: '#00ff88' }
      });
      
      // Empirical (if samples exist)
      if (samples.length > 0 && viewMode === 'pdf') {
        if (dist.type === 'continuous') {
          const kde = kernelDensityEstimation(samples);
          traces.push({
            x: kde.x,
            y: kde.y,
            type: 'scatter',
            mode: 'lines',
            name: 'KDE (Empirical)',
            line: { color: '#ffaa00', width: 2, dash: 'dash' }
          });
          
          // Histogram
          const hist = histogram(samples);
          const histX = [];
          const histY = [];
          
          for (let i = 0; i < hist.counts.length; i++) {
            histX.push(hist.binEdges[i]);
            histY.push(hist.counts[i] / (samples.length * hist.binWidth));
          }
          
          traces.push({
            x: histX,
            y: histY,
            type: 'bar',
            name: 'Histogram',
            marker: { color: 'rgba(100, 100, 100, 0.3)' },
            width: hist.binWidth * 0.9
          });
        }
      }
      
    } else if (viewMode === 'qq') {
      // Q-Q Plot
      if (samples.length > 0) {
        const sorted = [...samples].sort((a, b) => a - b);
        const theoretical = sorted.map((_, i) => {
          const p = (i + 0.5) / sorted.length;
          // Inverse CDF approximation for normal
          return params.mu + params.sigma * Math.sqrt(2) * erfInv(2 * p - 1);
        });
        
        traces.push({
          x: theoretical,
          y: sorted,
          type: 'scatter',
          mode: 'markers',
          name: 'Q-Q Plot',
          marker: { color: '#00ff88', size: 4 }
        });
        
        // Reference line
        const minVal = Math.min(...theoretical);
        const maxVal = Math.max(...theoretical);
        traces.push({
          x: [minVal, maxVal],
          y: [minVal, maxVal],
          type: 'scatter',
          mode: 'lines',
          name: 'Reference',
          line: { color: '#666', dash: 'dash', width: 2 }
        });
      }
    }
    
    const layout = {
      paper_bgcolor: '#0f0f0f',
      plot_bgcolor: '#0f0f0f',
      font: { family: 'JetBrains Mono, monospace', color: '#e0e0e0', size: 11 },
      xaxis: {
        title: viewMode === 'qq' ? 'Theoretical Quantiles' : 'x',
        gridcolor: '#222',
        zerolinecolor: '#333'
      },
      yaxis: {
        title: viewMode === 'pdf' ? 'Density' : viewMode === 'cdf' ? 'Probability' : 'Sample Quantiles',
        gridcolor: '#222',
        zerolinecolor: '#333'
      },
      margin: { l: 60, r: 30, t: 30, b: 50 },
      showlegend: true,
      legend: { x: 0.7, y: 0.95 }
    };
    
    return <Plot data={traces} layout={layout} style={{ width: '100%', height: '500px' }} config={{ displayModeBar: false }} />;
  };
  
  return (
    <div className="distribution-lab">
      <header className="lab-header">
        <h2>Distribution Laboratory</h2>
        <p className="lab-description">
          Explore probability distributions with theoretical & empirical analysis
        </p>
      </header>
      
      <div className="lab-grid">
        {/* Control Panel */}
        <div className="lab-sidebar">
          <div className="panel">
            <div className="panel-title">Distribution Selection</div>
            
            <div className="control-group">
              <label className="control-label">Distribution Type</label>
              <select value={selectedDist} onChange={(e) => handleDistChange(e.target.value)}>
                <optgroup label="Continuous">
                  {Object.entries(distributions)
                    .filter(([_, d]) => d.type === 'continuous')
                    .map(([key, d]) => (
                      <option key={key} value={key}>{d.name}</option>
                    ))}
                </optgroup>
                <optgroup label="Discrete">
                  {Object.entries(distributions)
                    .filter(([_, d]) => d.type === 'discrete')
                    .map(([key, d]) => (
                      <option key={key} value={key}>{d.name}</option>
                    ))}
                </optgroup>
              </select>
            </div>
            
            {dist.params.map(param => (
              <div key={param.key} className="control-group">
                <label className="control-label">
                  {param.name}
                  <span className="control-value">{params[param.key]?.toFixed(2)}</span>
                </label>
                <input
                  type="range"
                  min={param.min}
                  max={param.max}
                  step={param.step}
                  value={params[param.key] || param.default}
                  onChange={(e) => handleParamChange(param.key, e.target.value)}
                />
              </div>
            ))}
            
            <div className="control-group">
              <label className="control-label">
                Sample Size
                <span className="control-value">{sampleSize}</span>
              </label>
              <input
                type="range"
                min="100"
                max="10000"
                step="100"
                value={sampleSize}
                onChange={(e) => setSampleSize(parseInt(e.target.value))}
              />
            </div>
            
            <button className="button" onClick={generateSamples}>
              Generate Samples
            </button>
            
            <div className="button-group" style={{ marginTop: '12px' }}>
              <button className="button button-secondary" onClick={addToComparison}>
                Add to Compare
              </button>
            </div>
          </div>
          
          {/* Statistics Panel */}
          {samples.length > 0 && (
            <div className="panel">
              <div className="panel-title">Sample Statistics</div>
              
              <div className="stats-grid">
                <div className="stat-box">
                  <div className="stat-label">Mean</div>
                  <div className="stat-value">{stats.mean?.toFixed(4)}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Std Dev</div>
                  <div className="stat-value">{stats.std?.toFixed(4)}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Variance</div>
                  <div className="stat-value">{stats.variance?.toFixed(4)}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Skewness</div>
                  <div className="stat-value">{stats.skewness?.toFixed(4)}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Kurtosis</div>
                  <div className="stat-value">{stats.kurtosis?.toFixed(4)}</div>
                </div>
                {stats.ksTest && (
                  <div className="stat-box">
                    <div className="stat-label">KS Test</div>
                    <div className="stat-value" style={{ color: stats.ksTest.reject ? '#ff4444' : '#00ff88' }}>
                      {stats.ksTest.reject ? '✗' : '✓'}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        
        {/* Visualization Panel */}
        <div className="lab-main">
          <div className="tabs">
            <button 
              className={`tab ${viewMode === 'pdf' ? 'active' : ''}`}
              onClick={() => setViewMode('pdf')}
            >
              PDF/PMF
            </button>
            <button 
              className={`tab ${viewMode === 'cdf' ? 'active' : ''}`}
              onClick={() => setViewMode('cdf')}
            >
              CDF
            </button>
            <button 
              className={`tab ${viewMode === 'compare' ? 'active' : ''}`}
              onClick={() => setViewMode('compare')}
            >
              Compare
            </button>
            <button 
              className={`tab ${viewMode === 'qq' ? 'active' : ''}`}
              onClick={() => setViewMode('qq')}
            >
              Q-Q Plot
            </button>
          </div>
          
          <div className="plot-container">
            {renderPlot()}
          </div>
          
          {/* Comparison List */}
          {viewMode === 'compare' && compareDistributions.length > 0 && (
            <div className="panel">
              <div className="panel-title">Comparison List</div>
              <div className="comparison-list">
                {compareDistributions.map((d, i) => (
                  <div key={i} className="comparison-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '20px', height: '3px', background: d.color }}></div>
                      <span>{d.name}</span>
                      <span style={{ color: '#666' }}>
                        ({Object.entries(d.params).map(([k, v]) => `${k}=${v.toFixed(2)}`).join(', ')})
                      </span>
                    </div>
                    <button 
                      className="button button-secondary"
                      style={{ padding: '4px 12px', width: 'auto' }}
                      onClick={() => removeFromComparison(i)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper function for Q-Q plot
const erfInv = (x) => {
  const a = 0.147;
  const b = 2 / (Math.PI * a) + Math.log(1 - x * x) / 2;
  const sqrt1 = Math.sqrt(b * b - Math.log(1 - x * x) / a);
  const sqrt2 = Math.sqrt(sqrt1 - b);
  return sqrt2 * Math.sign(x);
};

export default DistributionLab;
