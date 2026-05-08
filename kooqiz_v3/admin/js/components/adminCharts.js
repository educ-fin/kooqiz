/**
 * js/components/adminCharts.js
 * Wrappers Chart.js pour le dashboard
 */

const AdminCharts = {
  _instances: {},

  _destroy(id) {
    if (this._instances[id]) {
      this._instances[id].destroy();
      delete this._instances[id];
    }
  },

  _defaults() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1A1A20',
          borderColor: 'rgba(201,168,76,0.3)',
          borderWidth: 1,
          titleColor: '#F0EDE8',
          bodyColor: '#9A9490',
          padding: 12,
        },
      },
    };
  },

  /* ---- Graphique CA (ligne) ---- */
  revenue(canvasId, labels, values) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this._instances[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          data:            values,
          borderColor:     '#C9A84C',
          backgroundColor: 'rgba(201,168,76,0.08)',
          borderWidth:     2.5,
          pointBackgroundColor: '#C9A84C',
          pointRadius:     4,
          pointHoverRadius:6,
          fill:            true,
          tension:         0.4,
        }],
      },
      options: {
        ...this._defaults(),
        scales: {
          x: {
            grid:   { color:'rgba(255,255,255,0.04)' },
            ticks:  { color:'#5A5650', font:{ size:11 } },
          },
          y: {
            grid:   { color:'rgba(255,255,255,0.04)' },
            ticks:  { color:'#5A5650', font:{ size:11 },
              callback: v => new Intl.NumberFormat('fr-FR',{notation:'compact'}).format(v) + ' F',
            },
          },
        },
      },
    });
  },

  /* ---- Graphique donut (répartition) ---- */
  donut(canvasId, labels, values, colors) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const palette = colors || ['#C9A84C','#60A5FA','#34D399','#FB923C','#F87171','#A78BFA','#FCD34D'];
    this._instances[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data:            values,
          backgroundColor: palette,
          borderColor:     '#141418',
          borderWidth:     3,
          hoverOffset:     8,
        }],
      },
      options: {
        ...this._defaults(),
        plugins: {
          ...this._defaults().plugins,
          legend: {
            display: true,
            position:'bottom',
            labels: { color:'#9A9490', font:{ size:11 }, padding:16, boxWidth:12, boxHeight:12 },
          },
        },
        cutout: '68%',
      },
    });
  },

  /* ---- Graphique barres ---- */
  bars(canvasId, labels, datasets) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this._instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: datasets.map((ds, i) => ({
          label:           ds.label,
          data:            ds.data,
          backgroundColor: ['rgba(201,168,76,0.7)','rgba(96,165,250,0.7)'][i] || 'rgba(201,168,76,0.7)',
          borderRadius:    4,
          borderSkipped:   false,
        })),
      },
      options: {
        ...this._defaults(),
        plugins: {
          ...this._defaults().plugins,
          legend: datasets.length > 1
            ? { display:true, labels:{ color:'#9A9490', font:{ size:11 } } }
            : { display:false },
        },
        scales: {
          x: { grid:{ color:'rgba(255,255,255,0.04)' }, ticks:{ color:'#5A5650', font:{ size:11 } } },
          y: {
            grid:  { color:'rgba(255,255,255,0.04)' },
            ticks: { color:'#5A5650', font:{ size:11 },
              callback: v => new Intl.NumberFormat('fr-FR',{notation:'compact'}).format(v),
            },
          },
        },
      },
    });
  },

  destroyAll() {
    Object.keys(this._instances).forEach(id => this._destroy(id));
  },
};

window.AdminCharts = AdminCharts;
