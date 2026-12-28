const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;
const isDev = process.env.VITE_DEV_SERVER_URL !== undefined;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 700,
    backgroundColor: '#0E1116',
    title: 'Gerak Studio — Editor Motion Graphics Desktop',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
    autoHideMenuBar: false,
  });

  if (isDev) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  buildIndonesianMenu();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function sendAction(action) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('menu-action', action);
  }
}

function buildIndonesianMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Proyek Baru', accelerator: 'CmdOrCtrl+N', click: () => sendAction('new-project') },
        { label: 'Buka Proyek (.gerak)...', accelerator: 'CmdOrCtrl+O', click: () => sendAction('open-project') },
        { label: 'Simpan Proyek', accelerator: 'CmdOrCtrl+S', click: () => sendAction('save-project') },
        { type: 'separator' },
        { label: 'Impor Media (Gambar/Video/Audio)...', accelerator: 'CmdOrCtrl+I', click: () => sendAction('import-media') },
        { label: 'Ekspor Video / Gambar...', accelerator: 'CmdOrCtrl+E', click: () => sendAction('export') },
        { type: 'separator' },
        { role: 'quit', label: 'Keluar' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Urungkan (Undo)', accelerator: 'CmdOrCtrl+Z', click: () => sendAction('undo') },
        { label: 'Ulangi (Redo)', accelerator: 'CmdOrCtrl+Shift+Z', click: () => sendAction('redo') },
        { type: 'separator' },
        { label: 'Duplikat Layer', accelerator: 'CmdOrCtrl+D', click: () => sendAction('duplicate') },
        { label: 'Potong di Playhead', accelerator: 'CmdOrCtrl+B', click: () => sendAction('split') },
        { label: 'Hapus Layer', accelerator: 'Delete', click: () => sendAction('delete') },
      ],
    },
    {
      label: 'Tampilan',
      submenu: [
        { label: 'Muat Ulang', role: 'reload' },
        { label: 'Layar Penuh', role: 'togglefullscreen' },
        { type: 'separator' },
        { label: 'Perbesar Antarmuka', role: 'zoomIn' },
        { label: 'Perkecil Antarmuka', role: 'zoomOut' },
        { label: 'Reset Zoom', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'Alat Pengembang', role: 'toggleDevTools' },
      ],
    },
    {
      label: 'Bantuan',
      submenu: [
        { label: 'Pintasan Keyboard', click: () => sendAction('shortcuts') },
        {
          label: 'Tentang Gerak Studio',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'Tentang Gerak Studio',
              message: 'Gerak Studio v1.0.0',
              detail:
                'Editor motion graphics, animasi keyframe, kurva Bézier, dan efek visual untuk PC/Desktop dalam Bahasa Indonesia.\nTerinspirasi dari alur kerja Alight Motion.',
            });
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// Native file save/open dialogs for .gerak project files
ipcMain.handle('dialog:save-project', async (_event, { defaultName, content }) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Simpan Proyek Gerak Studio',
    defaultPath: defaultName || 'proyek.gerak',
    filters: [{ name: 'Proyek Gerak Studio', extensions: ['gerak', 'json'] }],
  });
  if (canceled || !filePath) return { saved: false };
  fs.writeFileSync(filePath, content, 'utf-8');
  return { saved: true, filePath };
});

ipcMain.handle('dialog:open-project', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Buka Proyek Gerak Studio',
    properties: ['openFile'],
    filters: [{ name: 'Proyek Gerak Studio', extensions: ['gerak', 'json'] }],
  });
  if (canceled || !filePaths.length) return null;
  const content = fs.readFileSync(filePaths[0], 'utf-8');
  return { filePath: filePaths[0], content };
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
