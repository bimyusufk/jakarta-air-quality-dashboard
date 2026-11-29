/**
 * script.js
 * Jakarta Air Quality Intelligence 2010–2025
 * All charts read from data_jakarta.json and data_stasiun.json
 */

'use strict';

/* ═══════════════════════════════════════════════════════════════════════════
   CONSTANTS & HELPERS
   ═══════════════════════════════════════════════════════════════════════════ */

const CAT_COLORS = {
  'BAIK':               '#16a34a',
  'SEDANG':             '#2563eb',
  'TIDAK SEHAT':        '#ea580c',
  'SANGAT TIDAK SEHAT': '#dc2626',
  'BERBAHAYA':          '#7f1d1d',
};

const CAT_ORDER = ['BAIK', 'SEDANG', 'TIDAK SEHAT', 'SANGAT TIDAK SEHAT', 'BERBAHAYA'];

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

const UNHEALTHY_CATS = new Set(['TIDAK SEHAT', 'SANGAT TIDAK SEHAT', 'BERBAHAYA']);

/** Station short labels */
const STATION_LABELS = {
  'DKI1 (Bunderan HI)':  'DKI1',
  'DKI2 (Kelapa Gading)':'DKI2',
  'DKI3 (Jagakarsa)':    'DKI3',
  'DKI4 (Lubang Buaya)': 'DKI4',
  'DKI5 (Kebon Jeruk)':  'DKI5',
};
const STATION_KEYS = Object.keys(STATION_LABELS);

/** Category threshold lines for ISPU background bands */
const ISPU_BANDS = [
  { from: 0,   to: 50,  color: 'rgba(22,163,74,0.08)'  },
  { from: 50,  to: 100, color: 'rgba(37,99,235,0.08)'  },
  { from: 100, to: 200, color: 'rgba(234,88,12,0.10)'  },
  { from: 200, to: 300, color: 'rgba(220,38,38,0.10)'  },
  { from: 300, to: 600, color: 'rgba(127,29,29,0.10)'  },
];

/** Chart.js global defaults */
Chart.defaults.font.family = '-apple-system, "Segoe UI", system-ui, sans-serif';
Chart.defaults.font.size = 12;
Chart.defaults.color = '#57606a';
Chart.defaults.plugins.legend.labels.boxWidth = 12;
Chart.defaults.plugins.legend.labels.padding = 14;

/* ═══════════════════════════════════════════════════════════════════════════
   STATE
   ═══════════════════════════════════════════════════════════════════════════ */

let jakartaData  = [];   // data_jakarta.json
let stasiunData  = [];   // data_stasiun.json
let chartInstances = {}; // keyed by canvas id

/* Active filters */
let filters = {
  yearFrom:  2010,
  yearTo:    2025,
  category:  'ALL',
  station:   'ALL',
};

/* ═══════════════════════════════════════════════════════════════════════════
   DATA LOADING
   ═══════════════════════════════════════════════════════════════════════════ */

async function loadData() {
  try {
    const [jRes, sRes] = await Promise.all([
      fetch('data_jakarta.json'),
      fetch('data_stasiun.json'),
    ]);
    jakartaData = await jRes.json();
    stasiunData = await sRes.json();
    initFilters();
    renderAll();
  } catch (err) {
    console.error('Failed to load data:', err);
    document.getElementById('loading-indicator').innerHTML =
      '<span class="text-red-600">Gagal memuat data.</span>';
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   FILTER HELPERS
   ═══════════════════════════════════════════════════════════════════════════ */

function getYear(row) { return parseInt(row.tanggal.slice(0, 4), 10); }
function getMonth(row) { return parseInt(row.tanggal.slice(5, 7), 10) - 1; } // 0-based

/** Extract Jakarta-level data applying year and category filters */
function jakartaFiltered() {
  return jakartaData.filter(r => {
    const yr = getYear(r);
    if (yr < filters.yearFrom || yr > filters.yearTo) return false;
    if (filters.category !== 'ALL' && r.categori !== filters.category) return false;
    return true;
  });
}

/** Extract station data applying year and category filters (station filter handled per chart) */
function stasiunFiltered(extraStationFilter) {
  return stasiunData.filter(r => {
    const yr = getYear(r);
    if (yr < filters.yearFrom || yr > filters.yearTo) return false;
    if (filters.category !== 'ALL' && r.categori !== filters.category) return false;
    if (extraStationFilter && r.stasiun !== extraStationFilter) return false;
    return true;
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   FILTER UI INITIALISATION
   ═══════════════════════════════════════════════════════════════════════════ */

function initFilters() {
  const years = [...new Set(jakartaData.map(getYear))].sort((a,b)=>a-b);

  const fromSel = document.getElementById('filter-year-from');
  const toSel   = document.getElementById('filter-year-to');

  years.forEach(yr => {
    const label = yr === 2025 ? '2025 (parsial)' : String(yr);
    fromSel.insertAdjacentHTML('beforeend', `<option value="${yr}">${label}</option>`);
    toSel.insertAdjacentHTML('beforeend',   `<option value="${yr}"${yr===2025?' selected':''}>${label}</option>`);
  });
  fromSel.value = years[0];

  fromSel.addEventListener('change', onFilterChange);
  toSel.addEventListener('change',   onFilterChange);
  document.getElementById('filter-category').addEventListener('change', onFilterChange);
  document.getElementById('filter-station').addEventListener('change',  onFilterChange);
  document.getElementById('btn-reset').addEventListener('click', resetFilters);

  // Hide loading indicator
  document.getElementById('loading-indicator').classList.add('hidden');
}

function onFilterChange() {
  filters.yearFrom  = parseInt(document.getElementById('filter-year-from').value, 10);
  filters.yearTo    = parseInt(document.getElementById('filter-year-to').value,   10);
  filters.category  = document.getElementById('filter-category').value;
  filters.station   = document.getElementById('filter-station').value;

  // Clamp yearFrom <= yearTo
  if (filters.yearFrom > filters.yearTo) {
    filters.yearTo = filters.yearFrom;
    document.getElementById('filter-year-to').value = filters.yearFrom;
  }
  renderAll();
}

function resetFilters() {
  document.getElementById('filter-year-from').value = document.getElementById('filter-year-from').options[0].value;
  document.getElementById('filter-year-to').value   = 2025;
  document.getElementById('filter-category').value  = 'ALL';
  document.getElementById('filter-station').value   = 'ALL';
  onFilterChange();
}

/* ═══════════════════════════════════════════════════════════════════════════
   RENDER ORCHESTRATOR
   ═══════════════════════════════════════════════════════════════════════════ */

function renderAll() {
  const jd = jakartaFiltered();

  renderKPIs(jd);
  renderMonthlyTrend(jd);
  renderYearlyAvg(jd);
  renderCategoryDist(jd);
  renderCriticalPollutant(jd);
  renderStationContrib(jd);

  // Station charts use filters.station
  const stFilter = filters.station !== 'ALL' ? filters.station : null;
  const sd = stasiunFiltered(stFilter);
  renderStationAvgISPU(sd);
  renderStationUnhealthy(sd);

  // PM chart uses Jakarta data, year 2021+
  renderPMComparison();
  renderHeatmap(jd);
  renderTop10(jd);
}

/* ═══════════════════════════════════════════════════════════════════════════
   CHART UTILITIES
   ═══════════════════════════════════════════════════════════════════════════ */

/** Destroy & recreate a Chart.js instance */
function upsertChart(id, type, data, options) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
  const canvas = document.getElementById(id);
  if (!canvas) return;
  chartInstances[id] = new Chart(canvas, { type, data, options });
}

/** Show/hide empty message and canvas */
function toggleEmpty(canvasId, emptyId, isEmpty) {
  const canvas = document.getElementById(canvasId);
  const msg    = document.getElementById(emptyId);
  if (!canvas || !msg) return;
  if (isEmpty) {
    canvas.classList.add('hidden');
    msg.classList.remove('hidden');
  } else {
    canvas.classList.remove('hidden');
    msg.classList.add('hidden');
  }
}

/** Average of an array, ignoring null/undefined */
function avg(arr) {
  const valid = arr.filter(v => v != null && !isNaN(v));
  if (!valid.length) return null;
  return valid.reduce((s, v) => s + v, 0) / valid.length;
}

/** Tooltip label formatter for ISPU value */
const tooltipISPU = {
  callbacks: {
    label: ctx => ` ${ctx.dataset.label || ''}: ${ctx.parsed.y != null ? ctx.parsed.y.toFixed(1) : '—'}`,
  },
};

/* ═══════════════════════════════════════════════════════════════════════════
   KPI CARDS
   ═══════════════════════════════════════════════════════════════════════════ */

function renderKPIs(data) {
  const validMax = data.filter(r => r.max != null && r.max > 0);

  // Avg ISPU
  const avgISPU = avg(validMax.map(r => r.max));
  document.getElementById('kpi-avg').textContent = avgISPU != null ? avgISPU.toFixed(1) : '—';

  // Max ISPU
  if (validMax.length) {
    const maxRow = validMax.reduce((best, r) => r.max > best.max ? r : best, validMax[0]);
    document.getElementById('kpi-max').textContent = maxRow.max;
    document.getElementById('kpi-max-detail').textContent =
      `${maxRow.tanggal} · ${maxRow.stasiun || 'Tidak diketahui'} · ${maxRow.critical || '—'}`;
  } else {
    document.getElementById('kpi-max').textContent = '—';
    document.getElementById('kpi-max-detail').textContent = '—';
  }

  // % unhealthy days
  const unhealthyDays = validMax.filter(r => UNHEALTHY_CATS.has(r.categori)).length;
  const pct = validMax.length ? ((unhealthyDays / validMax.length) * 100).toFixed(1) : '—';
  document.getElementById('kpi-unhealthy').textContent = pct !== '—' ? `${pct}%` : '—';

  // Valid day count
  document.getElementById('kpi-valid-days').textContent = validMax.length.toLocaleString('id-ID');
}

/* ═══════════════════════════════════════════════════════════════════════════
   a. MONTHLY TREND LINE (with category band annotations via plugin)
   ═══════════════════════════════════════════════════════════════════════════ */

function renderMonthlyTrend(data) {
  const id = 'chart-monthly-trend';
  const emptyId = 'chart-monthly-trend-empty';

  // Group by YYYY-MM, compute avg max
  const map = {};
  data.forEach(r => {
    if (r.max == null || r.max <= 0) return;
    const key = r.tanggal.slice(0, 7); // YYYY-MM
    if (!map[key]) map[key] = [];
    map[key].push(r.max);
  });

  const labels = Object.keys(map).sort();
  const values = labels.map(k => avg(map[k]));

  if (!labels.length) { toggleEmpty(id, emptyId, true); return; }
  toggleEmpty(id, emptyId, false);

  // Category band annotation using chartjs-plugin-annotation is not loaded —
  // we use a custom beforeDraw plugin instead
  const bandPlugin = {
    id: 'ispu-bands',
    beforeDraw(chart) {
      const { ctx, scales: { y } } = chart;
      if (!y) return;
      ctx.save();
      ISPU_BANDS.forEach(b => {
        const top    = y.getPixelForValue(b.to);
        const bottom = y.getPixelForValue(b.from);
        const left   = chart.chartArea.left;
        const width  = chart.chartArea.width;
        ctx.fillStyle = b.color;
        ctx.fillRect(left, top, width, bottom - top);
      });
      ctx.restore();
    },
  };

  upsertChart(id, 'line', {
    labels,
    datasets: [{
      label: 'Rata-rata ISPU',
      data: values,
      borderColor: '#3b82d4',
      backgroundColor: 'rgba(59,130,212,0.08)',
      borderWidth: 2,
      pointRadius: 1,
      pointHoverRadius: 4,
      fill: true,
      tension: 0.3,
    }],
  }, {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: tooltipISPU,
      'ispu-bands': {},
    },
    scales: {
      x: {
        ticks: {
          maxTicksLimit: 20,
          maxRotation: 45,
          callback(val, i) {
            // Show only Jan each year
            const lbl = this.getLabelForValue(val);
            return lbl && lbl.endsWith('-01') ? lbl.slice(0, 4) : '';
          },
        },
        grid: { display: false },
      },
      y: {
        min: 0,
        title: { display: true, text: 'ISPU' },
      },
    },
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   b. YEARLY AVERAGE BAR
   ═══════════════════════════════════════════════════════════════════════════ */

function renderYearlyAvg(data) {
  const id = 'chart-yearly-avg';
  const emptyId = 'chart-yearly-avg-empty';

  const map = {};
  data.forEach(r => {
    if (r.max == null || r.max <= 0) return;
    const yr = String(getYear(r));
    if (!map[yr]) map[yr] = [];
    map[yr].push(r.max);
  });

  const years  = Object.keys(map).sort();
  const values = years.map(yr => avg(map[yr]));

  if (!years.length) { toggleEmpty(id, emptyId, true); return; }
  toggleEmpty(id, emptyId, false);

  const bgColors = years.map(yr => {
    const a = avg(map[yr]);
    if (a <= 50)  return CAT_COLORS['BAIK'];
    if (a <= 100) return CAT_COLORS['SEDANG'];
    if (a <= 200) return CAT_COLORS['TIDAK SEHAT'];
    if (a <= 300) return CAT_COLORS['SANGAT TIDAK SEHAT'];
    return CAT_COLORS['BERBAHAYA'];
  });

  const labels = years.map(yr => yr === '2025' ? '2025*' : yr);

  upsertChart(id, 'bar', {
    labels,
    datasets: [{
      label: 'Rata-rata ISPU',
      data: values,
      backgroundColor: bgColors,
      borderRadius: 4,
    }],
  }, {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: ctx => ` ISPU: ${ctx.parsed.y.toFixed(1)}`,
          afterLabel: ctx => ctx.label === '2025*' ? ' * Parsial (Jan–Feb)' : '',
        },
      },
    },
    scales: {
      x: { grid: { display: false } },
      y: { min: 0, title: { display: true, text: 'ISPU' } },
    },
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   c. CATEGORY DISTRIBUTION DOUGHNUT
   ═══════════════════════════════════════════════════════════════════════════ */

function renderCategoryDist(data) {
  const id = 'chart-category-dist';
  const emptyId = 'chart-category-dist-empty';

  const counts = {};
  data.forEach(r => {
    if (!r.categori) return;
    counts[r.categori] = (counts[r.categori] || 0) + 1;
  });

  const labels = CAT_ORDER.filter(c => counts[c]);
  if (!labels.length) { toggleEmpty(id, emptyId, true); return; }
  toggleEmpty(id, emptyId, false);

  upsertChart(id, 'doughnut', {
    labels,
    datasets: [{
      data: labels.map(c => counts[c]),
      backgroundColor: labels.map(c => CAT_COLORS[c]),
      borderWidth: 2,
      borderColor: '#fff',
      hoverOffset: 8,
    }],
  }, {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: { generateLabels: defaultDoughnutLabels },
      },
      tooltip: {
        callbacks: {
          label: ctx => ` ${ctx.label}: ${ctx.parsed.toLocaleString('id-ID')} hari`,
        },
      },
    },
  });
}

function defaultDoughnutLabels(chart) {
  const { data } = chart;
  return data.labels.map((label, i) => ({
    text: `${label} (${data.datasets[0].data[i].toLocaleString('id-ID')})`,
    fillStyle: data.datasets[0].backgroundColor[i],
    strokeStyle: '#fff',
    lineWidth: 2,
    hidden: false,
    index: i,
  }));
}

/* ═══════════════════════════════════════════════════════════════════════════
   d. CRITICAL POLLUTANT STACKED BAR
   ═══════════════════════════════════════════════════════════════════════════ */

function renderCriticalPollutant(data) {
  const id = 'chart-critical-pollutant';
  const emptyId = 'chart-critical-pollutant-empty';

  // Build { year: { pollutant: count } }
  const map = {};
  data.forEach(r => {
    if (!r.critical) return;
    const yr = String(getYear(r));
    if (!map[yr]) map[yr] = {};
    map[yr][r.critical] = (map[yr][r.critical] || 0) + 1;
  });

  const years     = Object.keys(map).sort();
  if (!years.length) { toggleEmpty(id, emptyId, true); return; }
  toggleEmpty(id, emptyId, false);

  // Collect all pollutants across years
  const pollutants = [...new Set(data.map(r => r.critical).filter(Boolean))].sort();

  const POLL_COLORS = {
    'PM25': '#f59e0b',
    'PM10': '#8b5cf6',
    'O3':   '#06b6d4',
    'SO2':  '#10b981',
    'CO':   '#ef4444',
    'NO2':  '#f97316',
  };

  const labels = years.map(yr => yr === '2025' ? '2025*' : yr);

  upsertChart(id, 'bar', {
    labels,
    datasets: pollutants.map(p => ({
      label: p,
      data: years.map(yr => map[yr][p] || 0),
      backgroundColor: POLL_COLORS[p] || '#94a3b8',
      borderRadius: 2,
    })),
  }, {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      tooltip: { mode: 'index', intersect: false },
    },
    scales: {
      x: { stacked: true, grid: { display: false } },
      y: { stacked: true, title: { display: true, text: 'Jumlah Hari' } },
    },
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   e. STATION CONTRIBUTOR (from jakartaData)
   ═══════════════════════════════════════════════════════════════════════════ */

function renderStationContrib(data) {
  const id = 'chart-station-contrib';
  const emptyId = 'chart-station-contrib-empty';

  const counts = {};
  data.forEach(r => {
    const st = r.stasiun || 'Tidak diketahui';
    counts[st] = (counts[st] || 0) + 1;
  });

  const entries = Object.entries(counts).sort((a,b) => b[1]-a[1]);
  if (!entries.length) { toggleEmpty(id, emptyId, true); return; }
  toggleEmpty(id, emptyId, false);

  const shortLabels = entries.map(([st]) => STATION_LABELS[st] || st);

  upsertChart(id, 'bar', {
    labels: shortLabels,
    datasets: [{
      label: 'Jumlah Hari',
      data: entries.map(([,v]) => v),
      backgroundColor: '#3b82d4',
      borderRadius: 4,
    }],
  }, {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title: (items) => entries[items[0].dataIndex][0],
          label: ctx => ` ${ctx.parsed.y.toLocaleString('id-ID')} hari`,
        },
      },
    },
    scales: {
      x: { grid: { display: false } },
      y: { title: { display: true, text: 'Jumlah Hari' } },
    },
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   f. AVERAGE ISPU PER STATION (from stasiunData)
   ═══════════════════════════════════════════════════════════════════════════ */

function renderStationAvgISPU(data) {
  const id = 'chart-station-avg';
  const emptyId = 'chart-station-avg-empty';

  const map = {};
  data.forEach(r => {
    if (r.max == null || r.max <= 0) return;
    const st = r.stasiun;
    if (!map[st]) map[st] = [];
    map[st].push(r.max);
  });

  const stations = STATION_KEYS.filter(st => filters.station === 'ALL' || st === filters.station);
  const avgs     = stations.map(st => avg(map[st] || []));
  const hasData  = avgs.some(v => v != null);

  if (!hasData) { toggleEmpty(id, emptyId, true); return; }
  toggleEmpty(id, emptyId, false);

  upsertChart(id, 'bar', {
    labels: stations.map(st => STATION_LABELS[st] || st),
    datasets: [{
      label: 'Rata-rata ISPU',
      data: avgs,
      backgroundColor: stations.map(() => '#7c5cd8'),
      borderRadius: 4,
    }],
  }, {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title: (items) => stations[items[0].dataIndex],
          label: ctx => ` ISPU: ${ctx.parsed.y != null ? ctx.parsed.y.toFixed(1) : '—'}`,
        },
      },
    },
    scales: {
      x: { grid: { display: false } },
      y: { min: 0, title: { display: true, text: 'ISPU' } },
    },
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   g. % DAYS ISPU > 100 PER STATION
   ═══════════════════════════════════════════════════════════════════════════ */

function renderStationUnhealthy(data) {
  const id = 'chart-station-unhealthy';
  const emptyId = 'chart-station-unhealthy-empty';

  const totalMap = {};
  const over100  = {};

  data.forEach(r => {
    if (r.max == null) return;
    const st = r.stasiun;
    totalMap[st] = (totalMap[st] || 0) + 1;
    if (r.max > 100) over100[st] = (over100[st] || 0) + 1;
  });

  const stations = STATION_KEYS.filter(st => filters.station === 'ALL' || st === filters.station);
  const pcts     = stations.map(st => {
    const tot = totalMap[st];
    if (!tot) return null;
    return ((over100[st] || 0) / tot) * 100;
  });

  const hasData = pcts.some(v => v != null);
  if (!hasData) { toggleEmpty(id, emptyId, true); return; }
  toggleEmpty(id, emptyId, false);

  upsertChart(id, 'bar', {
    labels: stations.map(st => STATION_LABELS[st] || st),
    datasets: [{
      label: '% Hari ISPU > 100',
      data: pcts,
      backgroundColor: '#ea580c',
      borderRadius: 4,
    }],
  }, {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title: (items) => stations[items[0].dataIndex],
          label: ctx => ` ${ctx.parsed.y != null ? ctx.parsed.y.toFixed(1) : '—'}%`,
        },
      },
    },
    scales: {
      x: { grid: { display: false } },
      y: { min: 0, max: 100, title: { display: true, text: '%' } },
    },
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   h. PM2.5 vs PM10 PER YEAR (2021–2025 only, from jakartaData)
   ═══════════════════════════════════════════════════════════════════════════ */

function renderPMComparison() {
  const id = 'chart-pm-comparison';
  const emptyId = 'chart-pm-comparison-empty';

  // Apply year & category filter but always clamp to >= 2021
  const data = jakartaData.filter(r => {
    const yr = getYear(r);
    if (yr < 2021) return false;
    if (yr < filters.yearFrom || yr > filters.yearTo) return false;
    if (filters.category !== 'ALL' && r.categori !== filters.category) return false;
    return true;
  });

  const pm25map = {};
  const pm10map = {};

  data.forEach(r => {
    const yr = String(getYear(r));
    if (r.pm25 != null) {
      if (!pm25map[yr]) pm25map[yr] = [];
      pm25map[yr].push(r.pm25);
    }
    if (r.pm10 != null) {
      if (!pm10map[yr]) pm10map[yr] = [];
      pm10map[yr].push(r.pm10);
    }
  });

  const years = [...new Set([...Object.keys(pm25map), ...Object.keys(pm10map)])].sort();
  if (!years.length) { toggleEmpty(id, emptyId, true); return; }
  toggleEmpty(id, emptyId, false);

  const labels  = years.map(yr => yr === '2025' ? '2025*' : yr);
  const pm25avg = years.map(yr => avg(pm25map[yr] || []));
  const pm10avg = years.map(yr => avg(pm10map[yr] || []));

  upsertChart(id, 'line', {
    labels,
    datasets: [
      {
        label: 'PM2.5',
        data: pm25avg,
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245,158,11,0.1)',
        borderWidth: 2,
        pointRadius: 4,
        fill: false,
        tension: 0.3,
      },
      {
        label: 'PM10',
        data: pm10avg,
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139,92,246,0.1)',
        borderWidth: 2,
        pointRadius: 4,
        fill: false,
        tension: 0.3,
      },
    ],
  }, {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      tooltip: { mode: 'index', intersect: false },
    },
    scales: {
      x: { grid: { display: false } },
      y: { min: 0, title: { display: true, text: 'ISPU' } },
    },
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   i. SEASONAL HEATMAP (table, month × year)
   ═══════════════════════════════════════════════════════════════════════════ */

function renderHeatmap(data) {
  const container = document.getElementById('heatmap-container');
  const emptyDiv  = document.getElementById('heatmap-empty');

  // Build { year: { month: [values] } }
  const map = {};
  data.forEach(r => {
    if (r.max == null || r.max <= 0) return;
    const yr = getYear(r);
    const mo = getMonth(r); // 0-based
    if (!map[yr]) map[yr] = {};
    if (!map[yr][mo]) map[yr][mo] = [];
    map[yr][mo].push(r.max);
  });

  const years = Object.keys(map).map(Number).sort((a,b)=>a-b);

  if (!years.length) {
    container.innerHTML = '';
    emptyDiv.classList.remove('hidden');
    return;
  }
  emptyDiv.classList.add('hidden');

  // Compute value range for coloring
  let minVal = Infinity, maxVal = -Infinity;
  years.forEach(yr => {
    for (let m = 0; m < 12; m++) {
      const a = avg(map[yr][m] || []);
      if (a != null) { minVal = Math.min(minVal, a); maxVal = Math.max(maxVal, a); }
    }
  });

  function cellColor(val) {
    if (val == null) return '#f3f4f6';
    if (val <= 50)  return '#bbf7d0';
    if (val <= 100) return '#bfdbfe';
    if (val <= 200) return '#fed7aa';
    if (val <= 300) return '#fecaca';
    return '#fca5a5';
  }

  let html = '<table class="heatmap-table"><thead><tr>';
  html += '<th class="heatmap-th-year">Tahun</th>';
  MONTH_NAMES.forEach(m => { html += `<th class="heatmap-th">${m}</th>`; });
  html += '</tr></thead><tbody>';

  years.forEach(yr => {
    html += `<tr><td class="heatmap-td-year">${yr === 2025 ? '2025*' : yr}</td>`;
    for (let m = 0; m < 12; m++) {
      const a = avg(map[yr][m] || []);
      const color = cellColor(a);
      const display = a != null ? a.toFixed(0) : '—';
      html += `<td class="heatmap-cell" style="background:${color}" title="${MONTH_NAMES[m]} ${yr}: ${display}">${display}</td>`;
    }
    html += '</tr>';
  });

  html += '</tbody></table>';
  html += '<p class="text-xs text-gray-400 mt-1">* 2025 parsial (Jan–Feb)</p>';
  container.innerHTML = html;
}

/* ═══════════════════════════════════════════════════════════════════════════
   j. TOP 10 WORST DAYS TABLE
   ═══════════════════════════════════════════════════════════════════════════ */

function renderTop10(data) {
  const tbody  = document.getElementById('top10-body');
  const emptyId = 'top10-empty';
  const tableEl = document.getElementById('top10-table');

  const valid = data.filter(r => r.max != null && r.max > 0);
  if (!valid.length) {
    tbody.innerHTML = '';
    tableEl.classList.add('hidden');
    document.getElementById(emptyId).classList.remove('hidden');
    return;
  }

  tableEl.classList.remove('hidden');
  document.getElementById(emptyId).classList.add('hidden');

  const top10 = [...valid].sort((a,b) => b.max - a.max).slice(0, 10);

  tbody.innerHTML = top10.map((r, i) => {
    const catColor = CAT_COLORS[r.categori] || '#57606a';
    return `
    <tr class="border-b border-gray-100 hover:bg-gray-50 transition-colors">
      <td class="table-td">${r.tanggal}</td>
      <td class="table-td text-xs">${r.stasiun || 'Tidak diketahui'}</td>
      <td class="table-td text-center font-bold" style="color:${catColor}">${r.max}</td>
      <td class="table-td">${r.critical || '—'}</td>
      <td class="table-td">
        <span class="inline-block px-2 py-0.5 rounded-full text-white text-xs font-medium" style="background:${catColor}">
          ${r.categori || '—'}
        </span>
      </td>
    </tr>`;
  }).join('');
}

/* ═══════════════════════════════════════════════════════════════════════════
   CUSTOM CHART.JS PLUGIN: ISPU BANDS
   Must be registered globally before charts are created
   ═══════════════════════════════════════════════════════════════════════════ */

Chart.register({
  id: 'ispuBands',
  beforeDraw(chart) {
    // Only apply to chart-monthly-trend
    if (chart.canvas.id !== 'chart-monthly-trend') return;
    const { ctx, scales: { y } } = chart;
    if (!y) return;
    ctx.save();
    ISPU_BANDS.forEach(b => {
      const yTop    = y.getPixelForValue(Math.min(b.to, y.max));
      const yBottom = y.getPixelForValue(Math.max(b.from, y.min));
      ctx.fillStyle = b.color;
      ctx.fillRect(chart.chartArea.left, yTop, chart.chartArea.width, yBottom - yTop);
    });
    ctx.restore();
  },
});

/* ═══════════════════════════════════════════════════════════════════════════
   BOOTSTRAP
   ═══════════════════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', loadData);
