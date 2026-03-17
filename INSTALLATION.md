# 📊 Statistical Laboratory - Guía de Instalación Completa

## 🎯 Prerequisitos

Antes de comenzar, asegúrate de tener instalado:

- **Node.js** (v16 o superior): [Descargar aquí](https://nodejs.org/)
- **Git**: [Descargar aquí](https://git-scm.com/)
- Un editor de código (recomendado: VS Code)

## 🚀 Instalación Local

### Paso 1: Clonar o descargar el proyecto

Si tienes Git:
```bash
git clone https://github.com/yourusername/statistical-lab.git
cd statistical-lab
```

O descarga el ZIP y extrae los archivos.

### Paso 2: Instalar dependencias

```bash
npm install
```

Esto instalará:
- React 18
- React Router
- Plotly.js (visualizaciones)
- Math.js (cálculos estadísticos)

### Paso 3: Ejecutar en modo desarrollo

```bash
npm start
```

La aplicación se abrirá en `http://localhost:3000`

## 📦 Despliegue en GitHub Pages

### Paso 1: Crear repositorio en GitHub

1. Ve a GitHub.com y crea un nuevo repositorio llamado `statistical-lab`
2. NO inicialices con README (ya tienes uno)

### Paso 2: Configurar el proyecto

Edita `package.json` y actualiza la línea:
```json
"homepage": "https://TU-USERNAME.github.io/statistical-lab"
```

Reemplaza `TU-USERNAME` con tu nombre de usuario de GitHub.

### Paso 3: Conectar repositorio local con GitHub

```bash
git init
git add .
git commit -m "Initial commit: Statistical Laboratory"
git branch -M main
git remote add origin https://github.com/TU-USERNAME/statistical-lab.git
git push -u origin main
```

### Paso 4: Desplegar

```bash
npm run deploy
```

Tu aplicación estará disponible en:
`https://TU-USERNAME.github.io/statistical-lab`

## 🔧 Estructura del Proyecto

```
statistical-lab/
├── public/
│   └── index.html              # HTML base
├── src/
│   ├── components/
│   │   ├── DistributionLab/    # Módulo de distribuciones
│   │   │   ├── DistributionLab.jsx
│   │   │   └── DistributionLab.css
│   │   ├── BayesianLab/        # Módulo bayesiano
│   │   │   ├── BayesianLab.jsx
│   │   │   └── BayesianLab.css
│   │   └── TimeSeriesLab/      # Módulo series temporales
│   │       ├── TimeSeriesLab.jsx
│   │       └── TimeSeriesLab.css
│   ├── utils/
│   │   ├── distributions.js    # 10 distribuciones + samplers
│   │   ├── stats.js            # Estadística descriptiva
│   │   ├── mcmc.js             # Inferencia bayesiana
│   │   └── timeseries.js       # Análisis temporal
│   ├── App.jsx                 # Componente principal
│   ├── App.css                 # Estilos globales
│   ├── index.js                # Punto de entrada
│   └── index.css               # Variables CSS
├── package.json
└── README.md
```

## 🧪 Cómo usar cada módulo

### 1. Distribution Laboratory

**Funcionalidades:**
- Selecciona entre 10 distribuciones (Normal, Gamma, Beta, Poisson, etc.)
- Ajusta parámetros con sliders en tiempo real
- Visualiza PDF/CDF/PMF teórico
- Genera muestras y compara con KDE empírico
- Q-Q plots para validación
- Compara múltiples distribuciones simultáneamente

**Workflow típico:**
1. Selecciona distribución (ej: Normal)
2. Ajusta μ y σ
3. Click "Generate Samples"
4. Observa ajuste teórico vs empírico
5. Revisa estadísticas y KS test

### 2. Bayesian Inference Laboratory

**Funcionalidades:**
- Modelos de verosimilitud: Binomial, Normal, Poisson
- Priors conjugados: Beta, Normal, Gamma
- Inferencia analítica para casos conjugados
- Visualización Prior → Posterior
- Diagnósticos MCMC (Geweke, ESS)

**Workflow típico:**
1. Selecciona modelo (ej: Binomial)
2. Configura prior (ej: Beta(2,2))
3. Ingresa datos: "1,0,1,1,0,1"
4. Click "Parse Data"
5. Click "Run Inference"
6. Observa cómo el posterior se actualiza

### 3. Time Series Laboratory

**Funcionalidades:**
- Modelos AR(p) con orden ajustable
- Forecasting con intervalos de confianza
- ACF/PACF para identificar órdenes
- Descomposición (tendencia + estacional + residual)
- Detección de cambios estructurales (Bayesian)
- Análisis espectral (periodograma)

**Workflow típico:**
1. Genera datos sintéticos (AR, Trend, Seasonal)
2. Ajusta orden AR(p)
3. Click "Analyze Series"
4. Revisa ACF/PACF
5. Observa forecast y change points

## 🎨 Personalización

### Cambiar colores

Edita `src/index.css`:
```css
:root {
  --accent-primary: #00ff88;  /* Verde neón */
  --accent-secondary: #00dd77;
  --bg-primary: #0a0a0a;      /* Fondo oscuro */
}
```

### Agregar nueva distribución

Edita `src/utils/distributions.js`:
```javascript
export const newDistPDF = (x, param1, param2) => {
  // Tu implementación
};

// Agregar al objeto distributions
export const distributions = {
  // ...
  newDist: {
    name: 'Mi Distribución',
    type: 'continuous',
    pdf: newDistPDF,
    sample: sampleNewDist,
    params: [...]
  }
};
```

## 🐛 Troubleshooting

### Error: "Module not found"
```bash
rm -rf node_modules package-lock.json
npm install
```

### Error en deploy a GitHub Pages
Verifica que `homepage` en `package.json` sea correcto.

### Gráficos no se renderizan
Verifica que Plotly.js esté instalado:
```bash
npm install plotly.js react-plotly.js
```

## 📚 Próximas extensiones sugeridas

- [ ] Agregar más distribuciones (t-Student, Weibull, etc.)
- [ ] Implementar HMC/NUTS para MCMC
- [ ] Modelo ARIMA completo
- [ ] Análisis TDA básico (persistent homology)
- [ ] Exportar datos a CSV/JSON
- [ ] Importar datasets desde archivo
- [ ] Tests múltiples automatizados
- [ ] Comparación de modelos (DIC, WAIC)

## 🤝 Contribuir

1. Fork el repositorio
2. Crea una rama: `git checkout -b feature/nueva-funcionalidad`
3. Commit: `git commit -m 'Agregar nueva funcionalidad'`
4. Push: `git push origin feature/nueva-funcionalidad`
5. Abre un Pull Request

## 📄 Licencia

MIT License - usa este código libremente para tus proyectos académicos o comerciales.

---

**¿Problemas o preguntas?** Abre un issue en GitHub.
