// ================================================================
// ZoneTab — Renderer
// ================================================================

// ---- State ----
let timeZones = [];
let premium = false;
const MAX_FREE_ZONES = 3;
let isMinimized = false;
let clockInterval = null;

// ---- IANA Time Zone List (common zones for the picker) ----
const IANA_ZONES = [
  'Africa/Cairo',       'Africa/Johannesburg', 'Africa/Lagos',      'Africa/Nairobi',
  'America/Anchorage',  'America/Argentina/Buenos_Aires',
  'America/Chicago',    'America/Denver',       'America/Halifax',   'America/Honolulu',
  'America/Los_Angeles','America/Mexico_City',  'America/New_York',  'America/Phoenix',
  'America/Santiago',   'America/Sao_Paulo',    'America/Toronto',   'America/Vancouver',
  'Asia/Bangkok',       'Asia/Dubai',           'Asia/Hong_Kong',    'Asia/Jakarta',
  'Asia/Jerusalem',     'Asia/Karachi',         'Asia/Kolkata',      'Asia/Kuala_Lumpur',
  'Asia/Manila',        'Asia/Seoul',           'Asia/Shanghai',     'Asia/Singapore',
  'Asia/Taipei',        'Asia/Tokyo',
  'Australia/Adelaide', 'Australia/Brisbane',   'Australia/Melbourne','Australia/Perth','Australia/Sydney',
  'Europe/Amsterdam',   'Europe/Berlin',        'Europe/Brussels',   'Europe/Dublin',
  'Europe/Helsinki',    'Europe/Istanbul',      'Europe/Kiev',       'Europe/Lisbon',
  'Europe/London',      'Europe/Madrid',        'Europe/Moscow',     'Europe/Oslo',
  'Europe/Paris',       'Europe/Prague',        'Europe/Rome',       'Europe/Stockholm',
  'Europe/Warsaw',      'Europe/Zurich',
  'Pacific/Auckland',   'Pacific/Fiji',         'Pacific/Honolulu',  'Pacific/Guam',
  'US/Alaska',          'US/Central',           'US/Eastern',        'US/Mountain',      'US/Pacific'
];

// ---- Zone label mapping (friendly names for IANA IDs) ----
function getZoneLabel(ianaId) {
  const parts = ianaId.split('/');
  const city = parts[parts.length - 1].replace(/_/g, ' ');
  const region = parts[0].replace(/_/g, ' ');

  // Special cases for US/*
  if (parts[0] === 'US') {
    const usNames = {
      'Alaska': 'Anchorage', 'Central': 'Chicago', 'Eastern': 'New York',
      'Mountain': 'Denver', 'Pacific': 'Los Angeles'
    };
    return usNames[parts[1]] || city;
  }

  // For continent/city format, return city with continent as subtitle
  return city;
}

// ---- Format time for a given IANA time zone ----
function formatTimeForZone(ianaId) {
  try {
    const now = new Date();
    const opts = { timeZone: ianaId, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true };
    return now.toLocaleTimeString('en-US', opts);
  } catch (e) {
    return '--:--:--';
  }
}

function formatDateForZone(ianaId) {
  try {
    const now = new Date();
    const opts = { timeZone: ianaId, weekday: 'short', month: 'short', day: 'numeric' };
    return now.toLocaleDateString('en-US', opts);
  } catch (e) {
    return '---';
  }
}

// ---- Render the time zone table ----
function renderTable() {
  const tbody = document.getElementById('zone-tbody');
  tbody.innerHTML = '';

  timeZones.forEach((zone, index) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="zone-label">${escapeHtml(zone.label)}</td>
      <td class="zone-time">${formatTimeForZone(zone.id)}</td>
      <td class="zone-date">${formatDateForZone(zone.id)}</td>
      <td><button class="zone-remove-btn" data-index="${index}" title="Remove">&#10005;</button></td>
    `;
    tbody.appendChild(tr);
  });

  // Attach remove handlers
  tbody.querySelectorAll('.zone-remove-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      removeZone(idx);
    });
  });

  updateAddButton();
  updateCompactView();
}

// ---- Update clock times only (for the 1-second interval) ----
function updateClocks() {
  const timeCells = document.querySelectorAll('#zone-table tbody .zone-time');
  const dateCells = document.querySelectorAll('#zone-table tbody .zone-date');

  timeZones.forEach((zone, i) => {
    if (timeCells[i]) timeCells[i].textContent = formatTimeForZone(zone.id);
    if (dateCells[i]) dateCells[i].textContent = formatDateForZone(zone.id);
  });

  if (isMinimized) {
    updateCompactView();
  }
}

// ---- Update compact bar ----
function updateCompactView() {
  if (timeZones.length > 0) {
    const first = timeZones[0];
    document.getElementById('compact-time').textContent = formatTimeForZone(first.id);
    document.getElementById('compact-label').textContent = first.label;
  }
}

// ---- Add / Remove zones ----
function addZone(ianaId) {
  if (!premium && timeZones.length >= MAX_FREE_ZONES) {
    return false;
  }

  // Prevent duplicate
  if (timeZones.some(z => z.id === ianaId)) {
    return false;
  }

  timeZones.push({ id: ianaId, label: getZoneLabel(ianaId) });
  saveState();
  renderTable();
  return true;
}

function removeZone(index) {
  if (index < 0 || index >= timeZones.length) return;
  timeZones.splice(index, 1);
  saveState();
  renderTable();
}

// ---- Update Add button state ----
function updateAddButton() {
  const btn = document.getElementById('btn-add-zone');
  const hint = document.getElementById('zone-limit-hint');

  if (premium) {
    btn.disabled = false;
    hint.textContent = '';
  } else if (timeZones.length >= MAX_FREE_ZONES) {
    btn.disabled = true;
    hint.textContent = `Free limit: ${MAX_FREE_ZONES} zones. Unlock Premium for unlimited.`;
  } else {
    btn.disabled = false;
    hint.textContent = `${timeZones.length}/${MAX_FREE_ZONES} free zones`;
  }
}

// ---- Save / Load state ----
function saveState() {
  localStorage.setItem('zonetab-zones', JSON.stringify(timeZones));
  localStorage.setItem('zonetab-premium', JSON.stringify(premium));
}

function loadState() {
  try {
    const saved = localStorage.getItem('zonetab-zones');
    if (saved) {
      timeZones = JSON.parse(saved);
    }
  } catch (e) {
    timeZones = [];
  }

  try {
    const savedPremium = localStorage.getItem('zonetab-premium');
    if (savedPremium) {
      premium = JSON.parse(savedPremium);
    }
  } catch (e) {
    premium = false;
  }

  // Default zones on first launch
  if (timeZones.length === 0) {
    timeZones = [
      { id: 'America/New_York', label: 'New York' },
      { id: 'America/Los_Angeles', label: 'Los Angeles' },
      { id: 'Europe/London', label: 'London' }
    ];
    saveState();
  }
}

// ---- Picker Modal ----
function openPicker() {
  const overlay = document.getElementById('picker-overlay');
  const searchInput = document.getElementById('picker-search');
  const list = document.getElementById('picker-list');

  overlay.classList.remove('hidden');
  searchInput.value = '';
  filterPickerList('');
  searchInput.focus();
}

function closePicker() {
  document.getElementById('picker-overlay').classList.add('hidden');
}

function filterPickerList(query) {
  const list = document.getElementById('picker-list');
  list.innerHTML = '';

  const q = query.toLowerCase().trim();
  let filtered = IANA_ZONES;

  if (q) {
    filtered = IANA_ZONES.filter(z =>
      z.toLowerCase().includes(q) ||
      getZoneLabel(z).toLowerCase().includes(q)
    );
  }

  if (filtered.length === 0) {
    const li = document.createElement('li');
    li.className = 'no-results';
    li.textContent = 'No matching time zones';
    list.appendChild(li);
    return;
  }

  filtered.forEach(zoneId => {
    const li = document.createElement('li');
    li.innerHTML = `
      <span>${escapeHtml(getZoneLabel(zoneId))}</span>
      <span class="tz-id">${escapeHtml(zoneId)}</span>
    `;
    li.addEventListener('click', () => {
      const added = addZone(zoneId);
      if (!added && !premium && timeZones.length >= MAX_FREE_ZONES) {
        // Show premium modal if at free limit
        closePicker();
        openPremium();
      } else {
        closePicker();
      }
    });
    list.appendChild(li);
  });
}

// ---- Premium Modal ----
async function openPremium() {
  const overlay = document.getElementById('premium-overlay');
  const form = document.getElementById('premium-form');
  const activated = document.getElementById('premium-activated');
  const error = document.getElementById('premium-error');

  overlay.classList.remove('hidden');
  error.classList.add('hidden');

  if (premium) {
    form.classList.add('hidden');
    activated.classList.remove('hidden');
  } else {
    form.classList.remove('hidden');
    activated.classList.add('hidden');
  }

  document.getElementById('premium-key').value = '';
}

function closePremium() {
  document.getElementById('premium-overlay').classList.add('hidden');
}

async function activatePremium() {
  const keyInput = document.getElementById('premium-key');
  const errorEl = document.getElementById('premium-error');
  const key = keyInput.value.trim();

  if (!key) {
    errorEl.textContent = 'Please enter a license key.';
    errorEl.classList.remove('hidden');
    return;
  }

  try {
    const result = await window.electronAPI.activateLicense(key);
    if (result.valid) {
      premium = true;
      saveState();
      updateAddButton();
      renderTable();

      // Update UI
      document.getElementById('premium-form').classList.add('hidden');
      document.getElementById('premium-activated').classList.remove('hidden');
      errorEl.classList.add('hidden');
    } else {
      errorEl.textContent = result.reason || 'Invalid license key.';
      errorEl.classList.remove('hidden');
    }
  } catch (e) {
    errorEl.textContent = 'Activation failed. Please try again.';
    errorEl.classList.remove('hidden');
  }
}

// ---- Minimize / Expand ----
function toggleMinimize() {
  window.electronAPI.minimize();
}

function setMinimizedState(state) {
  const compactView = document.getElementById('compact-view');
  const tableView = document.getElementById('table-view');
  const btnMinimize = document.getElementById('btn-minimize');

  if (state) {
    compactView.classList.remove('hidden');
    tableView.classList.add('hidden');
    btnMinimize.innerHTML = '&#9744;'; // restore icon
    isMinimized = true;
    updateCompactView();
  } else {
    compactView.classList.add('hidden');
    tableView.classList.remove('hidden');
    btnMinimize.innerHTML = '&#8722;'; // minimize icon
    isMinimized = false;
  }
}

// ---- Utility ----
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---- Initialization ----
async function init() {
  // Load saved state
  loadState();

  // Check with main process for license
  try {
    const lic = await window.electronAPI.getLicense();
    if (lic.premium) {
      premium = true;
      saveState();
    }
  } catch (e) {
    // Main process not available (dev mode without preload)
  }

  // Render
  renderTable();

  // Start clock interval
  clockInterval = setInterval(updateClocks, 1000);

  // ---- Event Listeners ----

  // Titlebar buttons
  document.getElementById('btn-minimize').addEventListener('click', toggleMinimize);
  document.getElementById('btn-close').addEventListener('click', () => window.electronAPI.close());
  document.getElementById('btn-premium').addEventListener('click', openPremium);

  // Add zone button
  document.getElementById('btn-add-zone').addEventListener('click', () => {
    if (!premium && timeZones.length >= MAX_FREE_ZONES) {
      openPremium();
    } else {
      openPicker();
    }
  });

  // Picker modal
  document.getElementById('picker-close').addEventListener('click', closePicker);
  document.getElementById('picker-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closePicker();
  });
  document.getElementById('picker-search').addEventListener('input', (e) => {
    filterPickerList(e.target.value);
  });

  // Premium modal
  document.getElementById('premium-close').addEventListener('click', closePremium);
  document.getElementById('premium-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closePremium();
  });
  document.getElementById('premium-activate-btn').addEventListener('click', activatePremium);
  document.getElementById('premium-key').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') activatePremium();
  });

  // Compact bar click to expand
  document.getElementById('compact-view').addEventListener('click', toggleMinimize);

  // Listen for window state changes from main process
  window.electronAPI.onWindowState((data) => {
    setMinimizedState(data.minimized);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePicker();
      closePremium();
    }
  });
}

// Boot
init();
