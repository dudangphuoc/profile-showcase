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

async function waitDomCommit(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        window.setTimeout(resolve, 0);
      })
  );
}

async function waitForStageSettle(page, expectedCode, expectedExpanded) {
  await page.evaluate(
    ({ code, expanded }) =>
      new Promise((resolve) => {
        const deadline = performance.now() + 1200;
        let prevMinY = Number.NaN;
        let prevMaxY = Number.NaN;
        let prevSheetTop = Number.NaN;
        let prevOffsetY = Number.NaN;
        let stableCount = 0;

        const tick = () => {
          const header = document.querySelector('header');
          const panel = document.querySelector('[data-session-panel]');
          const stage = document.querySelector('[data-stage-canvas]');
          const currentCode = panel?.getAttribute('data-session-panel') ?? '';
          const currentExpanded = panel?.getAttribute('data-mobile-expanded') === 'true';
          const minYRaw = stage?.dataset.stageMinY ?? '';
          const maxYRaw = stage?.dataset.stageMaxY ?? '';
          const offsetYRaw = stage?.dataset.viewOffsetY ?? '';

          if (
            header &&
            panel &&
            currentCode === code &&
            currentExpanded === expanded &&
            minYRaw !== '' &&
            maxYRaw !== '' &&
            offsetYRaw !== ''
          ) {
            const minY = Number(minYRaw);
            const maxY = Number(maxYRaw);
            const offsetY = Number(offsetYRaw);
            const headerBottom = header.getBoundingClientRect().bottom;
            const sheetTop = panel.getBoundingClientRect().top;
            const stageTop = Math.round(headerBottom + 16);
            const stageBottom = Math.max(stageTop + 80, Math.round(sheetTop - 16));
            const expectedOffsetY = Math.round(window.innerHeight * 0.5 - (stageTop + stageBottom) * 0.5);

            if (
              Math.abs(offsetY - expectedOffsetY) <= 2 &&
              !Number.isNaN(prevMinY) &&
              Math.abs(minY - prevMinY) <= 1 &&
              Math.abs(maxY - prevMaxY) <= 1 &&
              Math.abs(sheetTop - prevSheetTop) <= 1 &&
              Math.abs(offsetY - prevOffsetY) <= 1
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
            prevOffsetY = offsetY;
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
    { code: expectedCode, expanded: expectedExpanded }
  );
}

async function auditDomAndPixels(page, scopeLabel, checkStageBounds, measureSeam) {
  return page.evaluate(
    ({ label, checkStage, seam }) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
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
      const panelEl = document.querySelector('[data-session-panel]');

      const expanded = panelEl?.getAttribute('data-mobile-expanded') === 'true';
      const headerBottom = headerRect ? Math.round(headerRect.bottom) : 0;
      const sheetTop = sheetRect ? Math.round(sheetRect.top) : 0;
      const sheetBottom = sheetRect ? Math.round(sheetRect.bottom) : 0;
      const sheetHeight = sheetRect ? Math.round(sheetRect.height) : 0;
      const dockTop = dockRect ? Math.round(dockRect.top) : 0;
      const stageMinY = stageEl?.dataset.stageMinY ? Number(stageEl.dataset.stageMinY) : null;
      const stageMaxY = stageEl?.dataset.stageMaxY ? Number(stageEl.dataset.stageMaxY) : null;

      let objTopY = null;
      let objBottomY = null;
      let maxRowDelta = null;

      if (checkStage) {
        if (sheetBottom > dockTop + 1) {
          failures.push(`${label}: sheetBottom (${sheetBottom}) overlaps dockTop (${dockTop})`);
        }
        if (stageMinY === null || stageMaxY === null) {
          failures.push(`${label}: missing mobile stage projected bounds`);
        } else {
          if (stageMinY < headerBottom + 2) {
            failures.push(`${label}: 3D projected minY (${stageMinY}) < headerBottom + 2 (${headerBottom + 2})`);
          }
          if (stageMaxY > sheetTop - 2) {
            failures.push(`${label}: 3D projected maxY (${stageMaxY}) > sheetTop - 2 (${sheetTop - 2})`);
          }
        }

        const glCanvas = stageEl?.querySelector('canvas');
        if (glCanvas instanceof HTMLCanvasElement && vw > 0 && vh > 0) {
          let off = window.__verifyOffscreenCanvas;
          if (!(off instanceof HTMLCanvasElement)) {
            off = document.createElement('canvas');
            window.__verifyOffscreenCanvas = off;
          }
          if (off.width !== vw || off.height !== vh) {
            off.width = vw;
            off.height = vh;
          }
          const ctx2d = off.getContext('2d', { willReadFrequently: true });
          if (ctx2d) {
            ctx2d.clearRect(0, 0, vw, vh);
            ctx2d.drawImage(glCanvas, 0, 0, vw, vh);
            const data = ctx2d.getImageData(0, 0, vw, vh).data;

            for (let y = 0; y < vh; y += 1) {
              let run = 0;
              let maxRun = 0;
              let total = 0;
              for (let x = 8; x < vw - 8; x += 1) {
                const offset = (y * vw + x) * 4;
                const d =
                  Math.abs(data[offset] - 10) +
                  Math.abs(data[offset + 1] - 11) +
                  Math.abs(data[offset + 2] - 14);
                if (d >= 36) {
                  run += 1;
                  total += 1;
                  if (run > maxRun) maxRun = run;
                } else {
                  run = 0;
                }
              }
              if (maxRun >= 4 && total >= 6) {
                if (objTopY === null) objTopY = y;
                objBottomY = y;
              }
            }

            if (seam && objTopY !== null) {
              const yStart = Math.max(0, headerBottom + 8);
              const yEnd = Math.min(vh - 1, objTopY - 8);
              if (yEnd - yStart >= 4) {
                const xMin = Math.floor(vw * 0.15);
                const xMax = Math.max(xMin + 1, Math.floor(vw * 0.85));
                let prevMean = Number.NaN;
                let worst = 0;
                for (let y = yStart; y < yEnd; y += 1) {
                  let sum = 0;
                  for (let x = xMin; x < xMax; x += 1) {
                    const offset = (y * vw + x) * 4;
                    sum +=
                      0.2126 * data[offset] +
                      0.7152 * data[offset + 1] +
                      0.0722 * data[offset + 2];
                  }
                  const mean = sum / (xMax - xMin);
                  if (!Number.isNaN(prevMean)) {
                    const delta = Math.abs(mean - prevMean);
                    if (delta > worst) worst = delta;
                  }
                  prevMean = mean;
                }
                maxRowDelta = Number(worst.toFixed(2));
                if (maxRowDelta > 3.0) {
                  failures.push(`${label}: upper backdrop seam detected maxRowDelta=${maxRowDelta} > 3.0`);
                }
              }
            }
          }
        }

        if (objTopY === null || objBottomY === null) {
          failures.push(`${label}: no 3D hardware pixels detected on WebGL canvas`);
        } else {
          if (objTopY < headerBottom + 12) {
            failures.push(
              `${label}: rendered 3D objTopY (${objTopY}) < headerBottom + 12 (${headerBottom + 12})`
            );
          }
          if (objBottomY > sheetTop - 12) {
            failures.push(
              `${label}: rendered 3D objBottomY (${objBottomY}) > sheetTop - 12 (${sheetTop - 12})`
            );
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
        expanded,
        headerBottom,
        sheetTop,
        sheetBottom,
        sheetHeight,
        dockTop,
        stageMinY,
        stageMaxY,
        objTopY,
        objBottomY,
        gapHdr: objTopY !== null ? objTopY - headerBottom : null,
        gapSheet: objBottomY !== null ? sheetTop - objBottomY : null,
        maxRowDelta,
        bladeGrid
      };
    },
    { label: scopeLabel, checkStage: checkStageBounds, seam: measureSeam }
  );
}

const chromePath = findChromeBinary();
const liveUrl = (process.env.VERIFY_LIVE_URL ?? '').trim();
const saveShotsDir = (process.env.SAVE_SCREENSHOTS_DIR ?? '').trim();
if (saveShotsDir) {
  mkdirSync(saveShotsDir, { recursive: true });
}

const CHROMIUM_ARGS = [
  '--headless=new',
  '--no-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu-vsync',
  '--disable-background-timer-throttling',
  '--disable-extensions',
  '--disable-default-apps',
  '--mute-audio',
  '--no-first-run',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-webgl',
  '--ignore-gpu-blocklist'
];

async function verifyMobileViewport(vp, targetUrl, liveUrl, saveShotsDir, prefix, captureDesktop) {
  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: CHROMIUM_ARGS
  });

  const failures = [];
  const rows = [];

  try {
    const context = await browser.newContext({
      viewport: vp,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce'
    });
    const page = await context.newPage();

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
      await waitForStageSettle(page, code, false);

      const peekLabel = `${vp.width}x${vp.height} S${code} Peek`;
      const peekAudit = await auditDomAndPixels(page, peekLabel, true, idx === 0 || idx === 6 || idx === 11);
      failures.push(...peekAudit.failures);

      if (saveShotsDir && (idx === 0 || idx === 6)) {
        await page.screenshot({
          animations: 'disabled',
          path: path.join(saveShotsDir, `${prefix}-${vp.width}x${vp.height}-s${code}.png`)
        });
      }
      if (saveShotsDir && idx === 11) {
        await page.screenshot({
          animations: 'disabled',
          path: path.join(saveShotsDir, `${prefix}-${vp.width}x${vp.height}-s12-peek.png`)
        });
      }

      rows.push({
        vp: `${vp.width}x${vp.height}`,
        session: `S${code}`,
        state: 'Peek',
        headerBottom: peekAudit.headerBottom,
        sheetTop: peekAudit.sheetTop,
        sheetHeight: peekAudit.sheetHeight,
        objTopY: peekAudit.objTopY,
        gapHdr: peekAudit.gapHdr,
        objBottomY: peekAudit.objBottomY,
        gapSheet: peekAudit.gapSheet,
        stageMinY: peekAudit.stageMinY,
        stageMaxY: peekAudit.stageMaxY,
        maxRowDelta: peekAudit.maxRowDelta,
        bladeGrid: peekAudit.bladeGrid
      });

      await page.evaluate(() => {
        const btn = document.querySelector('[data-session-panel] button[aria-expanded]');
        if (btn instanceof HTMLElement) btn.click();
      });
      await waitForStageSettle(page, code, true);

      const expLabel = `${vp.width}x${vp.height} S${code} Expanded`;
      const expAudit = await auditDomAndPixels(page, expLabel, true, false);
      if (!expAudit.expanded) {
        failures.push(`${expLabel}: sheet did not enter expanded state`);
      }
      failures.push(...expAudit.failures);

      if (saveShotsDir && idx === 11) {
        await page.screenshot({
          animations: 'disabled',
          path: path.join(saveShotsDir, `${prefix}-${vp.width}x${vp.height}-s12-expanded.png`)
        });
      }

      rows.push({
        vp: `${vp.width}x${vp.height}`,
        session: `S${code}`,
        state: 'Expanded',
        headerBottom: expAudit.headerBottom,
        sheetTop: expAudit.sheetTop,
        sheetHeight: expAudit.sheetHeight,
        objTopY: expAudit.objTopY,
        gapHdr: expAudit.gapHdr,
        objBottomY: expAudit.objBottomY,
        gapSheet: expAudit.gapSheet,
        stageMinY: expAudit.stageMinY,
        stageMaxY: expAudit.stageMaxY,
        maxRowDelta: expAudit.maxRowDelta,
        bladeGrid: expAudit.bladeGrid
      });

      if (idx === SESSION_STOPS.length - 1) {
        await page.evaluate(() => {
          const btn = document.querySelector('[data-session-panel] button[aria-expanded]');
          if (btn instanceof HTMLElement) btn.click();
        });
        await waitDomCommit(page);
      }
    }

    await page.getByRole('button', { name: /Ask \/ Connect/i }).click();
    await page.locator('[role="dialog"]').waitFor({ timeout: 5000 });
    for (const tabName of ['Ask', 'Request CV', 'Direct Contact']) {
      await page.getByRole('tab', { name: tabName, exact: true }).click();
      await waitDomCommit(page);
      const tabAudit = await auditDomAndPixels(page, `${vp.width}x${vp.height} Dialog:${tabName}`, false, false);
      failures.push(...tabAudit.failures);
    }
    await page.getByRole('button', { name: 'Close dialog' }).click();
    await waitDomCommit(page);

    if (captureDesktop && saveShotsDir) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
          })
      );
      await page.screenshot({
        animations: 'disabled',
        path: path.join(saveShotsDir, `${prefix}-1440x900-desktop.png`)
      });
    }

    await context.close();
  } finally {
    await browser.close();
  }

  return { failures, rows };
}

let staticHandle = null;

try {
  let targetUrl = liveUrl;
  if (!targetUrl) {
    staticHandle = await startStaticServer();
    targetUrl = staticHandle.url;
  }

  const prefix = liveUrl ? 'live' : 'local';
  const results = await Promise.all(
    MOBILE_VIEWPORTS.map((vp, idx) =>
      verifyMobileViewport(
        vp,
        targetUrl,
        liveUrl,
        saveShotsDir,
        prefix,
        idx === MOBILE_VIEWPORTS.length - 1
      )
    )
  );

  const allFailures = results.flatMap((res) => res.failures);
  const summaryRows = results.flatMap((res) => res.rows);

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
  const minGapHdr = Math.min(
    ...summaryRows.map((row) => (typeof row.gapHdr === 'number' ? row.gapHdr : 999))
  );
  const minGapSheet = Math.min(
    ...summaryRows.map((row) => (typeof row.gapSheet === 'number' ? row.gapSheet : 999))
  );
  console.log(
    `verify-mobile-ui: PASS (56 Peek+Expanded pixel-verified 3D states + 6 dialog tabs = 62 checks, strict ±1px, minGapHdr=${minGapHdr}px, minGapSheet=${minGapSheet}px, maxUpperSeamDelta=${worstDelta})`
  );
} finally {
  if (staticHandle) {
    staticHandle.server.close();
  }
}
