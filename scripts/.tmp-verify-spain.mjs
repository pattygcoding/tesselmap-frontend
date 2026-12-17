import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const PORT = 5199;

const vite = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vite', '--port', String(PORT), '--strictPort'],
  { cwd: rootDir, shell: true, stdio: ['ignore', 'pipe', 'pipe'] },
);

async function waitForServer(url, timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Vite did not start in time');
}

try {
  await waitForServer(`http://localhost:${PORT}/`);
  const { chromium } = await import(
    '../../tesselmapper-backend/node_modules/playwright/index.mjs'
  );
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  await page.goto(`http://localhost:${PORT}/map/spain`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('path[data-iso3]', { timeout: 30000 });
  await page.waitForTimeout(800);
  const paths = await page.$$eval('path[data-iso3]', (nodes) =>
    nodes.map((n) => n.getAttribute('data-iso3')),
  );
  const labels = await page.$$eval('svg text', (nodes) => nodes.map((n) => n.textContent));
  const title = await page.title();
  const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 1200));
  await page.screenshot({ path: path.join(rootDir, '..', '.playwright-mcp', 'spain-editor.png') });
  console.log('title:', title);
  console.log('paths:', paths.length, paths.join(','));
  console.log('labels:', labels.length, labels.slice(0, 30).join(' | '));
  console.log('errors:', JSON.stringify(errors));
  console.log('body:', bodyText.replace(/\s+/g, ' ').slice(0, 700));
  await browser.close();
} finally {
  vite.kill();
  if (process.platform === 'win32') {
    try {
      spawn('taskkill', ['/pid', String(vite.pid), '/f', '/t']);
    } catch {
      // ignore
    }
  }
}
