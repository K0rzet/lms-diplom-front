import { chromium } from '@playwright/test';
import { createReadStream } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..', '..');
const workspaceRoot = path.resolve(projectRoot, '..');
const reportDir = path.join(workspaceRoot, 'allure-report-light');
const screenshotDir = path.join(workspaceRoot, 'allure-report-screenshots');
const screenshotPath = path.join(screenshotDir, 'allure-overview-light.png');

const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
]);

function sendFile(response, filePath) {
  const ext = path.extname(filePath);
  response.writeHead(200, {
    'Content-Type': contentTypes.get(ext) ?? 'application/octet-stream',
  });
  createReadStream(filePath).pipe(response);
}

async function createStaticServer() {
  await stat(path.join(reportDir, 'index.html'));

  const server = createServer(async (request, response) => {
    try {
      const requestUrl = new URL(request.url ?? '/', 'http://127.0.0.1');
      const rawPath = decodeURIComponent(requestUrl.pathname);
      const safePath = path.normalize(rawPath).replace(/^(\.\.[/\\])+/, '');
      const candidate = path.resolve(reportDir, `.${safePath}`);

      if (!candidate.startsWith(reportDir)) {
        response.writeHead(403).end('Forbidden');
        return;
      }

      const filePath = (await stat(candidate).catch(() => null))?.isDirectory()
        ? path.join(candidate, 'index.html')
        : candidate;

      await stat(filePath);
      sendFile(response, filePath);
    } catch {
      response.writeHead(404).end('Not found');
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to start Allure report server');
  }

  return { server, url: `http://127.0.0.1:${address.port}` };
}

const { server, url } = await createStaticServer();
const browser = await chromium.launch();

try {
  await mkdir(screenshotDir, { recursive: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    colorScheme: 'light',
  });

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    window.localStorage.setItem('theme', 'light');
    document.documentElement.classList.remove('theme_dark', 'dark');
    document.body.classList.remove('theme_dark', 'dark');
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.app, body');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`Allure report screenshot saved to ${screenshotPath}`);
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
