const { app, BrowserWindow, ipcMain, shell } = require('electron');

app.enableSandbox();
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

let mainWindow = null;
let pendingFilePath = null;
let rendererReady = false;
let serverPort = 0;
let launchArgsUsed = false;

const BOARD_FILE_RE = /\.(ce|c4v|wf|obf|obz|bridge|bridgebackup)$/i;
const MAX_OPEN_FILE_BYTES = 512 * 1024 * 1024;

function extractFileArg(argv) {
  for (const arg of argv.slice(1)) {
    if (arg.startsWith('-')) continue;
    if (BOARD_FILE_RE.test(arg) && fs.existsSync(arg)) {
      return path.resolve(arg);
    }
  }
  return null;
}

function sendFileToRenderer(filePath) {
  if (!filePath || !BOARD_FILE_RE.test(filePath)) return;
  if (!mainWindow || mainWindow.isDestroyed() || !rendererReady) {
    pendingFilePath = filePath;
    if (app.isReady() && (!mainWindow || mainWindow.isDestroyed())) void createWindow();
    return;
  }
  const data = readBoardFile(filePath);
  if (!data) return;
  try {
    const bytes = new Uint8Array(data);
    mainWindow.webContents.send('bridge:open-file', {
      name: path.basename(filePath),
      bytes,
    });
  } catch {}
}

function readBoardFile(filePath) {
  let fd;
  try {
    fd = fs.openSync(filePath, 'r');
  } catch {
    return null;
  }
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size > MAX_OPEN_FILE_BYTES) return null;
    return fs.readFileSync(fd);
  } catch {
    return null;
  } finally {
    fs.closeSync(fd);
  }
}

const NO_STORE = { 'Cache-Control': 'private, no-store' };

const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval' blob:",
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob: https:",
    "connect-src 'self' https:",
    "font-src 'self' data:",
    "manifest-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=()',
};

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function handleTts(req, res, port) {
  const origin = req.headers.origin;
  if (req.method !== 'POST' || origin !== `http://127.0.0.1:${port}`) {
    res.writeHead(403, NO_STORE);
    res.end();
    return;
  }
  try {
    const body = JSON.parse((await readBody(req, 4096)) || '{}');
    const q = String(body.q || '').trim().slice(0, 200);
    const tl = String(body.tl || 'en-US').trim().slice(0, 16);
    if (!q || !/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(tl)) {
      res.writeHead(400, NO_STORE);
      res.end();
      return;
    }
    const target = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
      tl,
    )}&q=${encodeURIComponent(q)}`;
    const upstream = await fetch(target, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
    });
    if (!upstream.ok) {
      res.writeHead(204, NO_STORE);
      res.end();
      return;
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.writeHead(200, { 'Content-Type': 'audio/mpeg', ...NO_STORE });
    res.end(buf);
  } catch {
    if (req.destroyed || res.headersSent) return;
    res.writeHead(204, NO_STORE);
    res.end();
  }
}

function startLocalServer(distDir) {
  return new Promise((resolve) => {
    let port = 0;
    const server = http.createServer(async (req, res) => {
      const urlStr = req.url || '/';
      if (urlStr.startsWith('/api/tts')) {
        handleTts(req, res, port);
        return;
      }

      const rawPath = urlStr.split('?')[0];
      const safeRelative = path.posix.normalize(rawPath).replace(/^(\.\.[\/\\])+/, '');
      const candidate = path.resolve(distDir, '.' + path.sep + safeRelative);
      const rel = path.relative(distDir, candidate);
      let filePath = path.join(distDir, 'index.html');
      if (rel && !rel.startsWith('..') && !path.isAbsolute(rel) && candidate.startsWith(distDir + path.sep)) {
        try {
          if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
            filePath = candidate;
          }
        } catch {}
      }
      const ext = path.extname(filePath).toLowerCase();
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { Allow: 'GET, HEAD', ...SECURITY_HEADERS });
        res.end();
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        ...SECURITY_HEADERS,
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(filePath)
        .on('error', () => res.destroy())
        .pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      port = server.address().port;
      resolve(port);
    });
  });
}

let creating = null;

function createWindow() {
  if (!creating) {
    creating = openWindow().finally(() => {
      creating = null;
    });
  }
  return creating;
}

async function openWindow() {
  const distDir = path.join(__dirname, '..', 'dist');
  if (!serverPort) serverPort = await startLocalServer(distDir);
  const port = serverPort;
  rendererReady = false;

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 480,
    minHeight: 400,
    title: 'BridgeAAC',
    icon: path.join(distDir, 'icon-512.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      webviewTag: false,
      allowRunningInsecureContent: false,
      navigateOnDragDrop: false,
      spellcheck: false,
    },
  });

  const appOrigin = `http://127.0.0.1:${port}`;
  const openOutside = (url) => {
    if (/^(https?:|mailto:)/i.test(url)) void shell.openExternal(url);
  };
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    let origin = '';
    try {
      origin = new URL(url).origin;
    } catch {}
    if (origin === appOrigin) return;
    event.preventDefault();
    if (origin) openOutside(url);
  });
  mainWindow.webContents.on('did-start-loading', () => {
    rendererReady = false;
  });
  mainWindow.webContents.session.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(permission === 'clipboard-sanitized-write');
  });
  mainWindow.webContents.session.setPermissionCheckHandler((_wc, permission) => permission === 'clipboard-sanitized-write');
  mainWindow.webContents.on('will-attach-webview', (event) => event.preventDefault());

  if (!launchArgsUsed) {
    launchArgsUsed = true;
    pendingFilePath = pendingFilePath || extractFileArg(process.argv);
  }

  await mainWindow.loadURL(`http://127.0.0.1:${port}/`);
}

ipcMain.on('bridge:renderer-ready', (event) => {
  if (!mainWindow || event.sender !== mainWindow.webContents) return;
  rendererReady = true;
  if (pendingFilePath) {
    const f = pendingFilePath;
    pendingFilePath = null;
    sendFileToRenderer(f);
  }
});

app.on('open-file', (event, filePath) => {
  event.preventDefault();
  sendFileToRenderer(filePath);
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
    const file = extractFileArg(argv);
    if (file) sendFileToRenderer(file);
  });

  app.whenReady().then(createWindow);

  app.on('activate', () => {
    if (!mainWindow || mainWindow.isDestroyed()) void createWindow();
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
