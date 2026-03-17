# 📊 Statistical Laboratory

Laboratorio interactivo para análisis estadístico avanzado, inferencia bayesiana y análisis de series temporales.

## 🚀 Instalación

```bash
# Clonar el repositorio
git clone https://github.com/yourusername/statistical-lab.git
cd statistical-lab

# Instalar dependencias
npm install

# Ejecutar en desarrollo
npm start
```

## 📦 Despliegue en GitHub Pages

```bash
# 1. Actualiza el "homepage" en package.json con tu username
# 2. Despliega
npm run deploy
```

## 🧪 Módulos

### 1. Distribution Lab
- 10+ distribuciones continuas y discretas
- Visualización PDF/CDF/PMF
- Comparación de múltiples distribuciones
- Simulación Monte Carlo
- Q-Q plots y tests de bondad de ajuste

### 2. Bayesian Inference Lab
- Prior → Likelihood → Posterior
- Priors conjugados (Beta, Normal, Gamma)
- MCMC sampling (Metropolis-Hastings)
- Diagnósticos de convergencia
- Tests estadísticos automatizados

### 3. Time Series Lab
- Autocorrelación (ACF/PACF)
- Modelos ARMA(p,q)
- Detección de cambios estructurales
- Descomposición temporal
- Análisis espectral

## 🛠️ Stack Tecnológico

- **React 18**: UI modular
- **Plotly.js**: Visualizaciones interactivas
- **Math.js**: Cálculos estadísticos
- **React Router**: Navegación entre módulos

## 📁 Estructura

```
src/
├── components/
│   ├── DistributionLab/
│   ├── BayesianLab/
│   └── TimeSeriesLab/
├── utils/
│   ├── distributions.js
│   ├── stats.js
│   ├── mcmc.js
│   └── timeseries.js
└── App.jsx
```

## 🎨 Diseño

Estética de osciloscopio científico:
- Fondo oscuro (#0a0a0a)
- Tipografía monoespaciada
- Curvas luminosas (#00ff88)
- Cuadrícula tenue
- Denso pero legible

## 📄 Licencia

MIT
