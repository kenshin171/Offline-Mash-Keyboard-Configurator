import { app, BrowserWindow, ipcMain, protocol, session } from 'electron';
import * as fs from 'node:fs';
import * as path from 'node:path';

const ALLOWED_VIDS = new Set([0x342d, 0x2e3c]);
const DFU_PID = 0xdfa0;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

// WebHID and WebUSB require a secure context; mash:// is registered as standard + secure
// so offline packaged builds work without file:// restrictions.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'mash',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

let excludedHidIds = new Set<string>();

function resolveDistFile(distDir: string, requestUrl: string): string {
  const parsed = new URL(requestUrl);
  let relPath = decodeURIComponent(parsed.pathname);
  if (relPath === '/' || relPath === '') {
    relPath = '/index.html';
  }
  const normalized = path.posix.normalize(relPath).replace(/^\/+/, '');
  const candidate = path.resolve(distDir, normalized);
  const resolvedDist = path.resolve(distDir);
  if (!candidate.startsWith(resolvedDist + path.sep) && candidate !== resolvedDist) {
    return path.join(resolvedDist, 'index.html');
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }
  return path.join(resolvedDist, 'index.html');
}

function registerOfflineProtocol(distDir: string): void {
  protocol.handle('mash', (request) => {
    const filePath = resolveDistFile(distDir, request.url);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    const data = fs.readFileSync(filePath);
    return new Response(data, {
      status: 200,
      headers: { 'Content-Type': contentType },
    });
  });
}

function configureDevicePermissions(): void {
  const ses = session.defaultSession;

  ses.setPermissionCheckHandler((_webContents, permission) => {
    return permission === 'hid' || permission === 'usb';
  });

  ses.setDevicePermissionHandler((details) => {
    if (details.deviceType !== 'hid' && details.deviceType !== 'usb') {
      return false;
    }
    const vendorId = (details.device as { vendorId?: number } | undefined)?.vendorId;
    return typeof vendorId === 'number' && ALLOWED_VIDS.has(vendorId);
  });

  ses.on('select-hid-device', (event, details, callback) => {
    event.preventDefault();
    const list = details.deviceList ?? [];
    const available = list.filter((d) => !excludedHidIds.has(d.deviceId));
    const preferred =
      available.find((d) => ALLOWED_VIDS.has(d.vendorId)) ?? available[0];
    callback(preferred ? preferred.deviceId : '');
  });

  ses.on('select-usb-device', (event, details, callback) => {
    event.preventDefault();
    const list = details.deviceList ?? [];
    const preferred =
      list.find((d) => d.vendorId === 0x342d && d.productId === DFU_PID) ??
      list.find((d) => ALLOWED_VIDS.has(d.vendorId)) ??
      list[0];
    callback(preferred ? preferred.deviceId : '');
  });
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 1024,
    minHeight: 680,
    title: 'MASH Configurator',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadURL('mash://app/index.html');
  }
}

app.whenReady().then(() => {
  const distDir = path.join(__dirname, '../dist');
  registerOfflineProtocol(distDir);
  configureDevicePermissions();

  ipcMain.handle('app:get-info', () => ({
    platform: process.platform,
    arch: process.arch,
    version: app.getVersion(),
    isPackaged: app.isPackaged,
  }));

  ipcMain.handle('hid:set-excluded-ids', (_event, ids: string[]) => {
    excludedHidIds = new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []);
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
