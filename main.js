const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const license = require('./license');

let mainWindow;
let isMinimized = false;
const LICENSE_FILE = path.join(app.getPath('userData'), 'zonetab.license');

// Default time zones for first launch
const DEFAULT_ZONES = [
  { id: 'America/New_York', label: 'New York' },
  { id: 'America/Los_Angeles', label: 'Los Angeles' },
  { id: 'Europe/London', label: 'London' }
];

function createWindow() {
  const { width: screenWidth } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: 380,
    height: 320,
    x: screenWidth - 400,
    y: 60,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    type: 'toolbar',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('index.html');

  // Prevent title from showing in taskbar
  mainWindow.setTitle('ZoneTab');

  // Don't show in Alt+Tab
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
}

// IPC: Window controls
ipcMain.on('window-minimize', () => {
  if (isMinimized) {
    // Expand back
    mainWindow.setSize(380, 320);
    isMinimized = false;
    mainWindow.webContents.send('window-state', { minimized: false });
  } else {
    // Minimize to compact bar
    mainWindow.setSize(280, 52);
    isMinimized = true;
    mainWindow.webContents.send('window-state', { minimized: true });
  }
});

ipcMain.on('window-close', () => {
  app.quit();
});

// IPC: Get license status
ipcMain.handle('get-license', () => {
  const lic = loadLicense();
  return {
    premium: lic.premium || false,
    maxZones: lic.premium ? Infinity : 3
  };
});

// IPC: Activate premium
ipcMain.handle('activate-license', (event, key) => {
  const result = license.validateKey(key);
  if (result.valid) {
    saveLicense({ premium: true, key });
  }
  return result;
});

function loadLicense() {
  try {
    if (fs.existsSync(LICENSE_FILE)) {
      return JSON.parse(fs.readFileSync(LICENSE_FILE, 'utf8'));
    }
  } catch (e) {
    // Corrupted, ignore
  }
  return { premium: false };
}

function saveLicense(data) {
  fs.writeFileSync(LICENSE_FILE, JSON.stringify(data, null, 2));
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
