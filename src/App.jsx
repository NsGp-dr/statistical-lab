import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import './App.css';

// Components (to be imported)
import DistributionLab from './components/DistributionLab/DistributionLab';
import BayesianLab from './components/BayesianLab/BayesianLab';
import TimeSeriesLab from './components/TimeSeriesLab/TimeSeriesLab';

function Navigation() {
  const location = useLocation();
  
  const navItems = [
    { path: '/', label: 'Distributions', icon: '📊' },
    { path: '/bayesian', label: 'Bayesian', icon: '🎯' },
    { path: '/timeseries', label: 'Time Series', icon: '📈' }
  ];
  
  return (
    <nav className="navigation">
      <div className="nav-header">
        <h1 className="nav-title">⚡ STATISTICAL LAB</h1>
        <div className="nav-subtitle">Interactive Statistical Analysis Platform</div>
      </div>
      
      <div className="nav-items">
        {navItems.map(item => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </Link>
        ))}
      </div>
      
      <div className="nav-footer">
        <div className="status-indicator">
          <div className="status-dot"></div>
          <span>System Ready</span>
        </div>
      </div>
    </nav>
  );
}

function App() {
  return (
    <Router basename="/statistical-lab">
      <div className="app">
        <Navigation />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<DistributionLab />} />
            <Route path="/bayesian" element={<BayesianLab />} />
            <Route path="/timeseries" element={<TimeSeriesLab />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
