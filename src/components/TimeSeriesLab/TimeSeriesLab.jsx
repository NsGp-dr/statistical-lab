import React, { useState } from 'react';
import Plot from 'react-plotly.js';
import {
  movingAverage,
  detrend,
  seasonalDecompose,
  fitAR,
  predictAR,
  bayesianChangePoint,
  augmentedDickeyFuller,
  periodogram,
  findDominantFrequency
} from '../../utils/timeseries';
import { autocorrelation, partialAutocorrelation } from '../../utils/stats';
import './TimeSeriesLab.css';

const TimeSeriesLab = () => {
  const [data, setData] = useState([]);
  const [dataInput, setDataInput] = useState('');
  const [viewMode, setViewMode] = useState('raw');
  const [arModel, setArModel] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [decomposition, setDecomposition] = useState(null);
  const [changePoint, setChangePoint] = useState(null);
  const [spectral, setSpectral] = useState(null);
  const [arOrder, setArOrder] = useState(2);
  const [forecastSteps, setForecastSteps] = useState(10);
  
  const parseData = () => {
    const parsed = dataInput
      .split(/[\s,\n]+/)
      .map(x => parseFloat(x))
      .filter(x => !isNaN(x));
    setData(parsed);
  };
  
  const generateSyntheticData = (type) => {
    const n = 200;
    const synthetic = [];
    
    if (type === 'ar') {
      // AR(1) process
      let y = 0;
      for (let i = 0; i < n; i++) {
        y = 0.7 * y + (Math.random() - 0.5);
        synthetic.push(y);
      }
    } else if (type === 'trend') {
      for (let i = 0; i < n; i++) {
        synthetic.push(0.05 * i + 2 * Math.sin(i / 10) + (Math.random() - 0.5));
      }
    } else if (type === 'seasonal') {
      const period = 12;
      for (let i = 0; i < n; i++) {
        const trend = 0.02 * i;
        const seasonal = 3 * Math.sin(2 * Math.PI * i / period);
        const noise = Math.random() - 0.5;
        synthetic.push(trend + seasonal + noise);
      }
    }
    
    setData(synthetic);
    setDataInput(synthetic.join(', '));
  };
  
  const analyzeTimeSeries = () => {
    if (data.length === 0) return;
    
    // Fit AR model
    const model = fitAR(data, arOrder);
    setArModel(model);
    
    // Forecast
    const pred = predictAR(data, model, forecastSteps);
    setForecast(pred);
    
    // Seasonal decomposition (if enough data)
    if (data.length > 24) {
      const decomp = seasonalDecompose(data, 12);
      setDecomposition(decomp);
    }
    
    // Change point detection
    const cp = bayesianChangePoint(data);
    setChangePoint(cp);
    
    // Spectral analysis
    const spec = periodogram(data);
    const dominant = findDominantFrequency(data);
    setSpectral({ ...spec, dominant });
  };
  
  const renderPlot = () => {
    if (data.length === 0) return null;
    
    const traces = [];
    
    if (viewMode === 'raw') {
      traces.push({
        y: data,
        type: 'scatter',
        mode: 'lines',
        name: 'Original Data',
        line: { color: '#00ff88', width: 2 }
      });
      
      // Add forecast if available
      if (forecast) {
        const forecastX = Array.from({ length: forecastSteps }, (_, i) => data.length + i);
        traces.push({
          x: forecastX,
          y: forecast.predictions,
          type: 'scatter',
          mode: 'lines',
          name: 'Forecast',
          line: { color: '#ffaa00', width: 2, dash: 'dash' }
        });
        
        // Confidence interval
        const upperBound = forecast.confidenceIntervals.map(ci => ci.upper);
        const lowerBound = forecast.confidenceIntervals.map(ci => ci.lower);
        
        traces.push({
          x: [...forecastX, ...forecastX.reverse()],
          y: [...upperBound, ...lowerBound.reverse()],
          fill: 'toself',
          fillcolor: 'rgba(255, 170, 0, 0.2)',
          line: { color: 'transparent' },
          showlegend: false,
          hoverinfo: 'skip'
        });
      }
      
      // Add change point marker
      if (changePoint) {
        traces.push({
          x: [changePoint.changePoint, changePoint.changePoint],
          y: [Math.min(...data), Math.max(...data)],
          type: 'scatter',
          mode: 'lines',
          name: `Change Point (p=${changePoint.confidence.toFixed(3)})`,
          line: { color: '#ff4444', width: 2, dash: 'dot' }
        });
      }
      
    } else if (viewMode === 'acf') {
      const acf = autocorrelation(data);
      traces.push({
        y: acf,
        type: 'bar',
        marker: { color: '#00ff88' },
        name: 'ACF'
      });
      
      // Confidence bounds
      const bound = 1.96 / Math.sqrt(data.length);
      traces.push({
        y: Array(acf.length).fill(bound),
        type: 'scatter',
        mode: 'lines',
        line: { color: '#666', dash: 'dash', width: 1 },
        showlegend: false
      });
      traces.push({
        y: Array(acf.length).fill(-bound),
        type: 'scatter',
        mode: 'lines',
        line: { color: '#666', dash: 'dash', width: 1 },
        showlegend: false
      });
      
    } else if (viewMode === 'pacf') {
      const pacf = partialAutocorrelation(data);
      traces.push({
        y: pacf,
        type: 'bar',
        marker: { color: '#ffaa00' },
        name: 'PACF'
      });
      
    } else if (viewMode === 'decomposition' && decomposition) {
      // Show trend, seasonal, residual
      traces.push({
        y: decomposition.trend,
        type: 'scatter',
        mode: 'lines',
        name: 'Trend',
        line: { color: '#00ff88', width: 2 }
      });
      traces.push({
        y: decomposition.seasonal,
        type: 'scatter',
        mode: 'lines',
        name: 'Seasonal',
        line: { color: '#ffaa00', width: 2 }
      });
      traces.push({
        y: decomposition.residual,
        type: 'scatter',
        mode: 'lines',
        name: 'Residual',
        line: { color: '#666', width: 1 }
      });
      
    } else if (viewMode === 'spectral' && spectral) {
      traces.push({
        x: spectral.frequencies,
        y: spectral.power,
        type: 'scatter',
        mode: 'lines',
        fill: 'tozeroy',
        line: { color: '#00ff88', width: 2 },
        name: 'Power Spectrum'
      });
    }
    
    const layout = {
      paper_bgcolor: '#0f0f0f',
      plot_bgcolor: '#0f0f0f',
      font: { family: 'JetBrains Mono, monospace', color: '#e0e0e0', size: 11 },
      xaxis: {
        title: viewMode === 'spectral' ? 'Frequency' : 'Time',
        gridcolor: '#222'
      },
      yaxis: {
        title: viewMode === 'acf' ? 'ACF' : viewMode === 'pacf' ? 'PACF' : 'Value',
        gridcolor: '#222'
      },
      margin: { l: 60, r: 30, t: 30, b: 50 },
      showlegend: true
    };
    
    return <Plot data={traces} layout={layout} style={{ width: '100%', height: '500px' }} config={{ displayModeBar: false }} />;
  };
  
  return (
    <div className="timeseries-lab">
      <header className="lab-header">
        <h2>Time Series Laboratory</h2>
        <p className="lab-description">
          ARMA Models | Decomposition | Change Point Detection | Spectral Analysis
        </p>
      </header>
      
      <div className="lab-grid">
        <div className="lab-sidebar">
          <div className="panel">
            <div className="panel-title">Data Input</div>
            
            <div className="control-group">
              <label className="control-label">Quick Generate</label>
              <div className="button-group">
                <button className="button button-secondary" onClick={() => generateSyntheticData('ar')}>
                  AR(1)
                </button>
                <button className="button button-secondary" onClick={() => generateSyntheticData('trend')}>
                  Trend
                </button>
                <button className="button button-secondary" onClick={() => generateSyntheticData('seasonal')}>
                  Seasonal
                </button>
              </div>
            </div>
            
            <div className="control-group">
              <label className="control-label">Or Paste Data</label>
              <textarea
                className="data-input"
                value={dataInput}
                onChange={(e) => setDataInput(e.target.value)}
                placeholder="12.3, 14.5, 13.1, ..."
                rows="5"
              />
              <button className="button button-secondary" onClick={parseData} style={{ marginTop: '8px' }}>
                Parse Data
              </button>
            </div>
            
            {data.length > 0 && (
              <div className="info-box success">
                ✓ Loaded {data.length} time points
              </div>
            )}
          </div>
          
          <div className="panel">
            <div className="panel-title">Model Configuration</div>
            
            <div className="control-group">
              <label className="control-label">
                AR Order (p)
                <span className="control-value">{arOrder}</span>
              </label>
              <input
                type="range"
                min="1"
                max="10"
                step="1"
                value={arOrder}
                onChange={(e) => setArOrder(parseInt(e.target.value))}
              />
            </div>
            
            <div className="control-group">
              <label className="control-label">
                Forecast Steps
                <span className="control-value">{forecastSteps}</span>
              </label>
              <input
                type="range"
                min="1"
                max="50"
                step="1"
                value={forecastSteps}
                onChange={(e) => setForecastSteps(parseInt(e.target.value))}
              />
            </div>
            
            <button className="button" onClick={analyzeTimeSeries}>
              ▶ Analyze Series
            </button>
          </div>
          
          {arModel && (
            <div className="panel">
              <div className="panel-title">Model Summary</div>
              
              <div className="stat-box">
                <div className="stat-label">AR({arModel.order}) Coefficients</div>
                <div className="stat-value" style={{ fontSize: '12px', wordBreak: 'break-all' }}>
                  [{arModel.coefficients.map(c => c.toFixed(3)).join(', ')}]
                </div>
              </div>
              
              <div className="stat-box" style={{ marginTop: '8px' }}>
                <div className="stat-label">Innovation Variance (σ²)</div>
                <div className="stat-value">{arModel.sigma2?.toFixed(6)}</div>
              </div>
              
              <div className="stat-box" style={{ marginTop: '8px' }}>
                <div className="stat-label">AIC</div>
                <div className="stat-value">{arModel.aic?.toFixed(2)}</div>
              </div>
            </div>
          )}
          
          {spectral && spectral.dominant && (
            <div className="panel">
              <div className="panel-title">Spectral Analysis</div>
              
              <div className="stat-box">
                <div className="stat-label">Dominant Frequency</div>
                <div className="stat-value">{spectral.dominant.frequency.toFixed(4)}</div>
              </div>
              
              <div className="stat-box" style={{ marginTop: '8px' }}>
                <div className="stat-label">Dominant Period</div>
                <div className="stat-value">{spectral.dominant.period.toFixed(2)}</div>
              </div>
            </div>
          )}
        </div>
        
        <div className="lab-main">
          <div className="tabs">
            <button className={`tab ${viewMode === 'raw' ? 'active' : ''}`} onClick={() => setViewMode('raw')}>
              Time Series
            </button>
            <button className={`tab ${viewMode === 'acf' ? 'active' : ''}`} onClick={() => setViewMode('acf')}>
              ACF
            </button>
            <button className={`tab ${viewMode === 'pacf' ? 'active' : ''}`} onClick={() => setViewMode('pacf')}>
              PACF
            </button>
            <button className={`tab ${viewMode === 'decomposition' ? 'active' : ''}`} onClick={() => setViewMode('decomposition')}>
              Decomposition
            </button>
            <button className={`tab ${viewMode === 'spectral' ? 'active' : ''}`} onClick={() => setViewMode('spectral')}>
              Spectrum
            </button>
          </div>
          
          <div className="plot-container">
            {renderPlot()}
          </div>
          
          {changePoint && viewMode === 'raw' && (
            <div className="info-box warning">
              ⚠ Potential structural change detected at t={changePoint.changePoint} (confidence: {(changePoint.confidence * 100).toFixed(1)}%)
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TimeSeriesLab;
