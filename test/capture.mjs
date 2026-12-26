import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'out');
fs.mkdirSync(OUT_DIR, { recursive: true });

const WIDTH = 756;
const HEIGHT = 1344;
const PORT = 4173;
const CDP_PORT = 9222;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

function findChrome() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chromium executable found.');
}

async function waitForJson(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Timed out waiting for CDP endpoint: ' + url);
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function run() {
  const server = await startStaticServer();
  const chromePath = findChrome();
  const userDataDir = path.join(OUT_DIR, '.chrome-profile');
  fs.rmSync(userDataDir, { recursive: true, force: true });

  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu-sandbox',
      '--ignore-gpu-blocklist',
      '--enable-unsafe-swiftshader',
      '--use-gl=angle',
      '--use-angle=swiftshader-webgl',
      `--window-size=${WIDTH},${HEIGHT}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let cdp;
  const errors = [];
  try {
    await waitForJson(`http://127.0.0.1:${CDP_PORT}/json/version`);
    const targets = await waitForJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const page = targets.find((t) => t.type === 'page') || targets[0];
    cdp = new CDPClient(page.webSocketDebuggerUrl);
    await cdp.connect();

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: true,
    });

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });

    // Wait until Three.js scene and debug hook are ready
    const readyStart = Date.now();
    let ready = false;
    while (Date.now() - readyStart < 25000) {
      const r = await cdp.send('Runtime.evaluate', {
        expression: 'Boolean(window.__SUNFLOWER_DEBUG__ && window.__SUNFLOWER_DEBUG__.getReadyState().fieldCount > 1000)',
        returnByValue: true,
      });
      if (r.result && r.result.value === true) {
        ready = true;
        break;
      }
      await new Promise((res) => setTimeout(res, 250));
    }
    if (!ready) throw new Error('App did not reach ready state in time.');

    // Wait a moment for webfonts & initial frames
    await cdp.send('Runtime.evaluate', {
      expression: 'document.fonts.ready',
      awaitPromise: true,
    });
    await new Promise((res) => setTimeout(res, 600));

    // Check console exceptions & WebGL warnings
    for (const ev of cdp.events) {
      if (ev.method === 'Runtime.exceptionThrown') {
        errors.push(ev.params.exceptionDetails?.text || 'Runtime exception');
      } else if (ev.method === 'Runtime.consoleAPICalled' && (ev.params.type === 'error' || ev.params.type === 'warning')) {
        const txt = ev.params.args?.map((a) => a.value ?? a.description ?? '').join(' ');
        if (txt) errors.push(`[${ev.params.type}] ${txt}`);
      }
    }

    // 1) Freeze and capture idle state
    await cdp.send('Runtime.evaluate', {
      expression: 'window.__SUNFLOWER_DEBUG__.freezeAt(0);',
    });
    await new Promise((res) => setTimeout(res, 250));
    const idleShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'shot_idle.png'), Buffer.from(idleShot.data, 'base64'));

    // 2) Capture exact reference-comparable note-open state (1 / 10)
    await cdp.send('Runtime.evaluate', {
      expression: 'window.__SUNFLOWER_DEBUG__.showReferenceNoteState();',
    });
    await new Promise((res) => setTimeout(res, 350));
    const noteShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'shot_note.png'), Buffer.from(noteShot.data, 'base64'));

    // 3) Verify pick lift & dismiss cycle
    await cdp.send('Runtime.evaluate', {
      expression: 'window.__SUNFLOWER_DEBUG__.pickHeroInstant(3);',
    });
    await new Promise((res) => setTimeout(res, 250));
    const pickedShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, 'shot_picked.png'), Buffer.from(pickedShot.data, 'base64'));

    const stateRes = await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const s1 = window.__SUNFLOWER_DEBUG__.getReadyState();
        window.__SUNFLOWER_DEBUG__.dismiss();
        const s2 = window.__SUNFLOWER_DEBUG__.getReadyState();
        return { s1, s2 };
      })()`,
      returnByValue: true,
    });

    console.log('CAPTURE_OK', JSON.stringify(stateRes.result.value));
    if (errors.length) {
      console.log('CONSOLE_ERRORS:', errors);
    } else {
      console.log('CONSOLE_ERRORS: none');
    }
  } finally {
    if (cdp) cdp.close();
    chrome.kill();
    server.close();
  }
}

run().catch((err) => {
  console.error('CAPTURE_FAILED:', err);
  process.exit(1);
});
