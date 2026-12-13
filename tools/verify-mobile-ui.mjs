import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'apps/web/dist');
const contentDir = path.join(rootDir, 'content');

const SESSION_STOPS = [
  0.0, 0.075, 0.15, 0.225, 0.3, 0.375, 0.45, 0.525, 0.6, 0.675, 0.75, 0.825, 0.9, 0.975
];

const MOBILE_VIEWPORTS = [
  { width: 360, height: 640 },
  { width: 390, height: 664 }
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium'
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(`No Chrome/Chromium binary found. Checked: ${candidates.join(', ')}`);
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(reqUrl.pathname);

      let filePath = path.join(distDir, pathname === '/' ? 'index.html' : pathname);
      if (pathname.startsWith('/content/')) {
        filePath = path.join(contentDir, pathname.slice('/content/'.length));
      }

      if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
        if (pathname.startsWith('/assets/') || pathname.startsWith('/fonts/') || pathname.startsWith('/api/')) {
          res.writeHead(404, { 'content-type': 'application/json' });
          res.end('{"error":"not-found"}');
          return;
        }
        filePath = path.join(distDir, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'content-type': MIME_TYPES[ext] ?? 'application/octet-stream' });
      res.end(readFileSync(filePath));
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new Error('Failed to bind ephemeral port'));
        return;
      }
      resolve({ server, url: `http://127.0.0.1:${address.port}` });
    });
  });
}

async function waitTwoFrames(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => resolve());
        });
      })
  );
}

async function waitForSessionSettle(page, expectedCode) {
  await page.evaluate(
    (code) =>
      new Promise((resolve) => {
        const deadline = performance.now() + 1100;
        let prevMinY = Number.NaN;
        let prevMaxY = Number.NaN;
        let prevSheetTop = Number.NaN;
        let stableCount = 0;

        const tick = () => {
          const panel = document.querySelector('[data-session-panel]');
          const stage = document.querySelector('[data-stage-canvas]');
          const currentCode = panel?.getAttribute('data-session-panel') ?? '';
          const minYRaw = stage?.dataset.stageMinY ?? '';
          const maxYRaw = stage?.dataset.stageMaxY ?? '';

          if (currentCode === code && minYRaw !== '' && maxYRaw !== '' && panel) {
            const minY = Number(minYRaw);
            const maxY = Number(maxYRaw);
            const sheetTop = Math.round(panel.getBoundingClientRect().top);
            if (
              !Number.isNaN(prevMinY) &&
              Math.abs(minY - prevMinY) <= 1 &&
              Math.abs(maxY - prevMaxY) <= 1 &&
              Math.abs(sheetTop - prevSheetTop) <= 1
            ) {
              stableCount += 1;
              if (stableCount >= 1) {
                resolve();
                return;
              }
            } else {
              stableCount = 0;
            }
            prevMinY = minY;
            prevMaxY = maxY;
            prevSheetTop = sheetTop;
          } else {
            stableCount = 0;
          }

          if (performance.now() >= deadline) {
            resolve();
            return;
          }
          window.requestAnimationFrame(tick);
        };

        window.requestAnimationFrame(tick);
      }),
    expectedCode
  );
}

async function auditDomLayout(page, scopeLabel, checkStageBounds) {
  return page.evaluate(
    ({ label, checkStage }) => {
      const vw = window.innerWidth;
      const docScrollWidth = document.documentElement.scrollWidth;
      const failures = [];

      if (docScrollWidth > vw) {
        failures.push(`${label}: documentElement.scrollWidth (${docScrollWidth}) > viewport (${vw})`);
      }

      const skipTags = new Set([
        'HTML',
        'BODY',
        'SCRIPT',
        'STYLE',
        'LINK',
        'META',
        'NOSCRIPT',
        'SVG',
        'PATH',
        'POLYLINE',
        'CIRCLE',
        'G',
        'CANVAS',
        'INPUT',
        'TEXTAREA',
        'IFRAME',
        'PRE',
        'CODE'
      ]);
      const roots = Array.from(document.querySelectorAll('header, [data-session-panel], nav, [role="dialog"]'));

      const isHidden = (el) => {
        if (el.classList.contains('sr-only')) return true;
        if (el.getAttribute('aria-hidden') === 'true') return true;
        if (el.closest('[aria-hidden="true"]')) return true;
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
          return true;
        }
        return false;
      };

      for (const root of roots) {
        if (isHidden(root)) continue;
        const rootRect = root.getBoundingClientRect();
        if (rootRect.width === 0 || rootRect.height === 0) continue;

        if (rootRect.left < -1 || rootRect.right > vw + 1) {
          failures.push(
            `${label}: root <${root.tagName.toLowerCase()}> outside viewport [${Math.round(rootRect.left)}, ${Math.round(rootRect.right)}] vs [0, ${vw}]`
          );
        }

        const elements = [root, ...Array.from(root.querySelectorAll('*'))];
        for (const el of elements) {
          if (skipTags.has(el.tagName)) continue;
          if (isHidden(el)) continue;

          const rect = el.getBoundingClientRect();
          if (rect.width < 1 || rect.height < 1) continue;

          const parent = el.parentElement;
          if (parent && parent !== document.body && root.contains(parent)) {
            const pStyle = getComputedStyle(parent);
            const pRect = parent.getBoundingClientRect();
            const isHorizontalScrollParent =
              pStyle.overflowX === 'auto' || pStyle.overflowX === 'scroll';
            if (pRect.width > 0 && !isHorizontalScrollParent) {
              if (rect.right > pRect.right + 1 || rect.left < pRect.left - 1) {
                const txt = (el.textContent ?? '').trim().slice(0, 32);
                failures.push(
                  `${label}: <${el.tagName.toLowerCase()}> ("${txt}") overflows parent horizontally [${rect.left.toFixed(1)}, ${rect.right.toFixed(1)}] > [${pRect.left.toFixed(1)}, ${pRect.right.toFixed(1)}]`
                );
              }
            }
          }

          if (rect.right > vw + 1 || rect.left < -1) {
            const txt = (el.textContent ?? '').trim().slice(0, 32);
            failures.push(
              `${label}: <${el.tagName.toLowerCase()}> ("${txt}") exceeds viewport [${rect.left.toFixed(1)}, ${rect.right.toFixed(1)}]`
            );
          }

          if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
            const txt = (el.textContent ?? '').trim().slice(0, 40);
            failures.push(
              `${label}: <${el.tagName.toLowerCase()}> ("${txt}") horizontal truncation scrollWidth=${el.scrollWidth} > clientWidth=${el.clientWidth}`
            );
          }
        }
      }

      const headerRect = document.querySelector('header')?.getBoundingClientRect();
      const sheetRect = document.querySelector('[data-session-panel]')?.getBoundingClientRect();
      const dockRect = document.querySelector('nav')?.getBoundingClientRect();
      const stageEl = document.querySelector('[data-stage-canvas]');

      const headerBottom = headerRect ? Math.round(headerRect.bottom) : 0;
      const sheetTop = sheetRect ? Math.round(sheetRect.top) : 0;
      const sheetBottom = sheetRect ? Math.round(sheetRect.bottom) : 0;
      const sheetHeight = sheetRect ? Math.round(sheetRect.height) : 0;
      const dockTop = dockRect ? Math.round(dockRect.top) : 0;
      const stageMinY = stageEl?.dataset.stageMinY ? Number(stageEl.dataset.stageMinY) : null;
      const stageMaxY = stageEl?.dataset.stageMaxY ? Number(stageEl.dataset.stageMaxY) : null;

      if (checkStage) {
        if (sheetBottom > dockTop + 1) {
          failures.push(`${label}: sheetBottom (${sheetBottom}) overlaps dockTop (${dockTop})`);
        }
        if (stageMinY === null || stageMaxY === null) {
          failures.push(`${label}: missing mobile stage projected bounds`);
        } else {
          if (stageMinY < headerBottom + 2) {
            failures.push(`${label}: 3D minY (${stageMinY}) < headerBottom + 2 (${headerBottom + 2})`);
          }
          if (stageMaxY > sheetTop - 2) {
            failures.push(`${label}: 3D maxY (${stageMaxY}) > sheetTop - 2 (${sheetTop - 2})`);
          }
        }
      }

      const bladeSwitcher = document.querySelector('[data-blade-switcher]');
      let bladeGrid = null;
      if (bladeSwitcher && !isHidden(bladeSwitcher)) {
        const swRect = bladeSwitcher.getBoundingClientRect();
        const btns = Array.from(bladeSwitcher.querySelectorAll('[data-blade-button]'));
        const rects = btns.map((b) => b.getBoundingClientRect());
        const cols = new Set(rects.map((r) => Math.round(r.left / 10)));
        const rows = new Set(rects.map((r) => Math.round(r.top / 10)));
        bladeGrid = { count: btns.length, cols: cols.size, rows: rows.size };
        if (btns.length !== 4 || cols.size !== 2 || rows.size !== 2) {
          failures.push(`${label}: blade switcher expected 2x2 grid (4 btns), got ${JSON.stringify(bladeGrid)}`);
        }
        for (const r of rects) {
          if (r.right > swRect.right + 1 || r.left < swRect.left - 1) {
            failures.push(`${label}: blade button clipped outside switcher`);
          }
        }
      }

      return {
        failures,
        headerBottom,
        sheetTop,
        sheetBottom,
        sheetHeight,
        dockTop,
        stageMinY,
        stageMaxY,
        bladeGrid
      };
    },
    { label: scopeLabel, checkStage: checkStageBounds }
  );
}

async function measureUpperSeamDelta(page, viewport, headerBottom, stageMinY) {
  const yStart = Math.max(0, Math.min(viewport.height - 4, Math.round(headerBottom + 8)));
  const yEnd = Math.min(viewport.height, Math.round(stageMinY - 8));
  const clipHeight = yEnd - yStart;
  const clipWidth = Math.floor(viewport.width);
  if (clipHeight < 4 || clipWidth < 4) {
    return 0;
  }

  const pngBuffer = await page.screenshot({
    type: 'png',
    clip: { x: 0, y: yStart, width: clipWidth, height: clipHeight }
  });
  const base64 = pngBuffer.toString('base64');

  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });
    if (img.naturalHeight < 2 || img.naturalWidth < 4) {
      return 0;
    }

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 0;
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

    const xMin = Math.floor(canvas.width * 0.15);
    const xMax = Math.max(xMin + 1, Math.floor(canvas.width * 0.85));
    const rowMeans = [];

    for (let y = 0; y < canvas.height; y += 1) {
      let sum = 0;
      let count = 0;
      for (let x = xMin; x < xMax; x += 1) {
        const offset = (y * canvas.width + x) * 4;
        const lum = 0.2126 * data[offset] + 0.7152 * data[offset + 1] + 0.0722 * data[offset + 2];
        sum += lum;
        count += 1;
      }
      rowMeans.push(sum / Math.max(1, count));
    }

    let maxDelta = 0;
    for (let i = 1; i < rowMeans.length; i += 1) {
      const delta = Math.abs(rowMeans[i] - rowMeans[i - 1]);
      if (delta > maxDelta) maxDelta = delta;
    }
    return Number(maxDelta.toFixed(2));
  }, base64);
}

function launchBrowser(executablePath) {
  return chromium.launch({
    executablePath,
    headless: true,
    args: [
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu-vsync',
      '--disable-background-timer-throttling',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist'
    ]
  });
}

async function runMobileViewportSweep(executablePath, vp, targetUrl, liveUrl, saveShotsDir) {
  const browser = await launchBrowser(executablePath);
  const context = await browser.newContext({
    viewport: vp,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce'
  });
  const page = await context.newPage();
  const failures = [];
  const rows = [];

  try {
    if (!liveUrl) {
      await page.route(
        (url) => url.hostname !== '127.0.0.1' && url.hostname !== 'localhost',
        (route) => route.abort()
      );
    }
    await page.goto(targetUrl, { waitUntil: liveUrl ? 'networkidle' : 'domcontentloaded' });
    await page.locator('[data-session-panel]').waitFor({ timeout: 10000 });

    for (let idx = 0; idx < SESSION_STOPS.length; idx += 1) {
      const code = String(idx + 1).padStart(2, '0');
      const stop = SESSION_STOPS[idx];
      await page.evaluate((p) => {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({ top: Math.round(p * maxScroll), behavior: 'instant' });
      }, stop);
      await waitForSessionSettle(page, code);

      const peekLabel = `${vp.width}x${vp.height} S${code} Peek`;
      const peekAudit = await auditDomLayout(page, peekLabel, true);
      failures.push(...peekAudit.failures);

      let maxRowDelta = null;
      if (idx === 0 || idx === 1 || idx === 6 || idx === 13) {
        maxRowDelta = await measureUpperSeamDelta(
          page,
          vp,
          peekAudit.headerBottom,
          peekAudit.stageMinY ?? peekAudit.headerBottom + 16
        );
        if (maxRowDelta > 3.0) {
          failures.push(`${peekLabel}: upper backdrop seam detected maxRowDelta=${maxRowDelta} > 3.0`);
        }
      }

      if (saveShotsDir && (idx === 0 || idx === 6)) {
        const prefix = liveUrl ? 'live' : 'local';
        await page.screenshot({
          path: path.join(saveShotsDir, `${prefix}-${vp.width}x${vp.height}-s${code}.png`)
        });
      }

      await page.getByRole('button', { name: 'Details', exact: true }).click();
      await waitTwoFrames(page);
      const expLabel = `${vp.width}x${vp.height} S${code} Expanded`;
      const expAudit = await auditDomLayout(page, expLabel, false);
      failures.push(...expAudit.failures);
      await page.getByRole('button', { name: 'Collapse', exact: true }).click();
      await waitTwoFrames(page);

      rows.push({
        vpWidth: vp.width,
        vpHeight: vp.height,
        sessionIdx: idx,
        vp: `${vp.width}x${vp.height}`,
        session: `S${code}`,
        headerBottom: peekAudit.headerBottom,
        stageMinY: peekAudit.stageMinY,
        stageMaxY: peekAudit.stageMaxY,
        sheetTop: peekAudit.sheetTop,
        sheetHeight: peekAudit.sheetHeight,
        expHeight: expAudit.sheetHeight,
        maxRowDelta,
        bladeGrid: peekAudit.bladeGrid
      });
    }

    await page.getByRole('button', { name: /Ask \/ Connect/i }).click();
    await page.locator('[role="dialog"]').waitFor({ timeout: 5000 });
    for (const tabName of ['Ask', 'Request CV', 'Direct Contact']) {
      await page.getByRole('tab', { name: tabName, exact: true }).click();
      await waitTwoFrames(page);
      const tabAudit = await auditDomLayout(page, `${vp.width}x${vp.height} Dialog:${tabName}`, false);
      failures.push(...tabAudit.failures);
    }
    await page.getByRole('button', { name: 'Close dialog' }).click();
    return { failures, rows };
  } finally {
    await context.close();
    await browser.close();
  }
}

const chromePath = findChromeBinary();
const liveUrl = (process.env.VERIFY_LIVE_URL ?? '').trim();
const saveShotsDir = (process.env.SAVE_SCREENSHOTS_DIR ?? '').trim();
if (saveShotsDir) {
  mkdirSync(saveShotsDir, { recursive: true });
}

let staticHandle = null;

try {
  let targetUrl = liveUrl;
  if (!targetUrl) {
    staticHandle = await startStaticServer();
    targetUrl = staticHandle.url;
  }

  const desktopTask = saveShotsDir
    ? (async () => {
        const desktopBrowser = await launchBrowser(chromePath);
        const desktopCtx = await desktopBrowser.newContext({
          viewport: { width: 1440, height: 900 },
          deviceScaleFactor: 1,
          reducedMotion: 'reduce'
        });
        try {
          const desktopPage = await desktopCtx.newPage();
          await desktopPage.goto(targetUrl, { waitUntil: liveUrl ? 'networkidle' : 'domcontentloaded' });
          await desktopPage.locator('[data-session-panel]').waitFor({ timeout: 10000 });
          await waitTwoFrames(desktopPage);
          const prefix = liveUrl ? 'live' : 'local';
          await desktopPage.screenshot({
            path: path.join(saveShotsDir, `${prefix}-1440x900-desktop.png`)
          });
        } finally {
          await desktopCtx.close();
          await desktopBrowser.close();
        }
      })()
    : Promise.resolve();

  const [viewportResults] = await Promise.all([
    Promise.all(
      MOBILE_VIEWPORTS.map((vp) => runMobileViewportSweep(chromePath, vp, targetUrl, liveUrl, saveShotsDir))
    ),
    desktopTask
  ]);

  const allFailures = [];
  const rawRows = [];
  for (const res of viewportResults) {
    allFailures.push(...res.failures);
    rawRows.push(...res.rows);
  }

  rawRows.sort(
    (a, b) => a.vpWidth - b.vpWidth || a.vpHeight - b.vpHeight || a.sessionIdx - b.sessionIdx
  );

  const summaryRows = rawRows.map(({ vpWidth: _w, vpHeight: _h, sessionIdx: _i, ...rest }) => rest);

  if (allFailures.length > 0) {
    console.error(`verify-mobile-ui FAILED (${allFailures.length} violations):`);
    for (const err of allFailures.slice(0, 40)) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  if (process.env.PRINT_SWEEP_TABLE === '1') {
    console.log(JSON.stringify(summaryRows, null, 2));
  }
  const worstDelta = Math.max(
    0,
    ...summaryRows.map((row) => (typeof row.maxRowDelta === 'number' ? row.maxRowDelta : 0))
  );
  console.log(
    `verify-mobile-ui: PASS (2 viewports x 14 sessions Peek+Expanded + 3 dialog tabs = 62 checks, strict ±1px, 0 clipping/truncation, 0 3D overlap, maxUpperSeamDelta=${worstDelta})`
  );
} finally {
  if (staticHandle) {
    staticHandle.server.close();
  }
}
