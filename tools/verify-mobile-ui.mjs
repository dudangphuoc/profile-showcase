import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'apps/web/dist');
const contentDir = path.join(rootDir, 'content');

const SESSION_STOPS = Array.from({ length: 16 }, (_, idx) =>
  idx === 0 ? 0.0 : idx === 15 ? 0.98 : Number(((idx + 0.35) / 16).toFixed(4))
);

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

function encodeVarint(value) {
  const bytes = [];
  let v = value >>> 0;
  while (v >= 0x80) {
    bytes.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  bytes.push(v);
  return bytes;
}

function encodeLenDelim(fieldNumber, payload) {
  if (payload.length === 0) return Buffer.alloc(0);
  const tag = Buffer.from(encodeVarint((fieldNumber << 3) | 2));
  const len = Buffer.from(encodeVarint(payload.length));
  return Buffer.concat([tag, len, payload]);
}

function encodeString(fieldNumber, value) {
  if (!value) return Buffer.alloc(0);
  return encodeLenDelim(fieldNumber, Buffer.from(value, 'utf8'));
}

function frameGrpcWeb(flag, payload) {
  const header = Buffer.alloc(5);
  header[0] = flag;
  header.writeUInt32BE(payload.length, 1);
  return Buffer.concat([header, payload]);
}

function readVarint(buf, start) {
  let result = 0;
  let shift = 0;
  let offset = start;
  while (offset < buf.length) {
    const byte = buf[offset] ?? 0;
    offset += 1;
    result |= (byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) {
      return { value: result >>> 0, next: offset };
    }
    shift += 7;
  }
  return { value: result >>> 0, next: offset };
}

function parseRequestThreadId(rawBody) {
  if (!rawBody || rawBody.length < 5) return '';
  const frameLen = rawBody.readUInt32BE(1);
  const payload = rawBody.subarray(5, 5 + frameLen);
  let offset = 0;
  while (offset < payload.length) {
    const tag = readVarint(payload, offset);
    offset = tag.next;
    const fieldNumber = tag.value >>> 3;
    const wireType = tag.value & 0x7;
    if (wireType === 2) {
      const len = readVarint(payload, offset);
      const slice = payload.subarray(len.next, len.next + len.value);
      if (fieldNumber === 2) {
        return slice.toString('utf8');
      }
      offset = len.next + len.value;
    } else if (wireType === 0) {
      offset = readVarint(payload, offset).next;
    } else if (wireType === 1) {
      offset += 8;
    } else if (wireType === 5) {
      offset += 4;
    } else {
      break;
    }
  }
  return '';
}

function buildMockCopilotGrpcResponse(threadId, text) {
  const turn = encodeString(2, threadId);
  const turnResp = encodeLenDelim(2, turn);
  const textDelta = encodeString(2, text);
  const agentEvent = encodeLenDelim(16, textDelta);
  const deltaResp = encodeLenDelim(1, agentEvent);
  const trailers = Buffer.from('grpc-status:0\r\n', 'utf8');
  return Buffer.concat([
    frameGrpcWeb(0x00, turnResp),
    frameGrpcWeb(0x00, deltaResp),
    frameGrpcWeb(0x80, trailers)
  ]);
}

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
  const mockRequests = [];
  let turnCounter = 0;

  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(reqUrl.pathname);

      if (req.method === 'POST' && pathname === '/copilot.v1.ChatService/Stream') {
        const chunks = [];
        req.on('data', (chunk) => chunks.push(chunk));
        req.on('end', () => {
          const bodyBuf = Buffer.concat(chunks);
          const incomingThreadId = parseRequestThreadId(bodyBuf);
          turnCounter += 1;
          const resolvedThreadId = incomingThreadId || 'thr-wave6-persist-001';
          mockRequests.push({ turn: turnCounter, incomingThreadId, resolvedThreadId });
          const replyText =
            !incomingThreadId
              ? [
                  '### Distributed Architecture Breakdown',
                  '',
                  '- **.NET & Clean Architecture (8+ years):** Sealed CQRS handlers, separated read/write EF Core sessions, external `.sql` query files, source-generated JSON, and Native AOT readiness.',
                  '- **Multi-Tenant Cloud POS (2,000+ merchants):** Dedicated DB-per-tenant isolation with fail-closed signed-JWT scoping, hierarchical `Store > Tenant > Platform` zero-migration config, and ~500 orders/sec NDJSON tax ledgers.',
                  '- **Real-Time IoT JT808 Ingestion (100K endpoints):** High-concurrency binary/hex decoding for ~50K concurrent vehicles at ~10K msg/s under 5s end-to-end latency and 99% uptime.',
                  '- **Applied AI & Hybrid RAG:** Self-hosted Microsoft Agent Framework (MAF) DAG orchestration, Qdrant vector search, Memgraph entity-graph traversal, and pre-retrieval tenant ACL guardrails.',
                  '- **Cloud, Mesh & SRE:** AWS, Kubernetes, self-hosted private mesh across 2,000+ sites, OpenTelemetry tracing, and sub-minute CI/CD pipelines.'
                ].join('\n')
              : 'He also brings 2 years of Golang gRPC (Gin, Fiber, Echo, Protobuf) and Node.js TypeScript production experience.';
          const payload = buildMockCopilotGrpcResponse(resolvedThreadId, replyText);
          res.writeHead(200, {
            'content-type': 'application/grpc-web+proto',
            'cache-control': 'no-store'
          });
          res.end(payload);
        });
        return;
      }

      let filePath = path.join(distDir, pathname === '/' ? 'index.html' : pathname);
      if (pathname.startsWith('/content/')) {
        filePath = path.join(contentDir, pathname.slice('/content/'.length));
      }

      if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
        if (
          pathname.startsWith('/assets/') ||
          pathname.startsWith('/fonts/') ||
          pathname.startsWith('/api/') ||
          pathname === '/favicon.svg'
        ) {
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
      resolve({ server, url: `http://127.0.0.1:${address.port}`, mockRequests });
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

async function waitForWheelScroll(page, selector, timeoutMs = 450, minTarget = 1) {
  await page.evaluate(
    ({ sel, limit, minTop }) =>
      new Promise((resolve) => {
        const deadline = performance.now() + limit;
        const tick = () => {
          const el = document.querySelector(sel);
          if ((el && el.scrollTop >= minTop) || performance.now() >= deadline) {
            window.requestAnimationFrame(() => resolve());
            return;
          }
          window.requestAnimationFrame(tick);
        };
        window.requestAnimationFrame(tick);
      }),
    { sel: selector, limit: timeoutMs, minTop: minTarget }
  );
}

async function wheelPanelToBottom(page, scrollerSelector, textareaSelector, label) {
  const failures = [];
  const init = await page.evaluate(
    ({ scrollerSel, taSel }) => {
      const scroller = document.querySelector(scrollerSel);
      const ta = document.querySelector(taSel);
      const panel = document.querySelector('[data-session-panel]');
      if (scroller) {
        scroller.scrollTop = 0;
      }
      const sRect = scroller?.getBoundingClientRect();
      const taRect = ta?.getBoundingClientRect();
      return {
        taOverscroll: ta ? getComputedStyle(ta).overscrollBehavior : '',
        scrollHeight: scroller?.scrollHeight ?? 0,
        clientHeight: scroller?.clientHeight ?? 0,
        cx: sRect ? sRect.left + sRect.width * 0.5 : 0,
        cy: sRect ? sRect.top + sRect.height * 0.5 : 0,
        taX: taRect ? taRect.left + taRect.width * 0.5 : 0,
        taY: taRect ? taRect.top + taRect.height * 0.5 : 0,
        taInView: Boolean(taRect && sRect && taRect.top >= sRect.top && taRect.bottom <= sRect.bottom),
        beforeSession: panel?.getAttribute('data-session-panel') ?? '',
        beforeWindowY: Math.round(window.scrollY)
      };
    },
    { scrollerSel: scrollerSelector, taSel: textareaSelector }
  );

  if (init.taOverscroll !== 'auto') {
    failures.push(`${label}: textarea overscrollBehavior expected "auto", got "${init.taOverscroll}"`);
  }

  const maxScroll = Math.max(0, init.scrollHeight - init.clientHeight);
  if (maxScroll <= 2) {
    return { failures, scrollTop: 0, maxScroll, reachedBottom: true };
  }

  if (init.taInView) {
    await page.mouse.move(init.taX, init.taY);
    await page.mouse.wheel(0, 220);
    await waitForWheelScroll(page, scrollerSelector, 450, 1);
    const fromTextarea = await page.evaluate(
      (sel) => document.querySelector(sel)?.scrollTop ?? 0,
      scrollerSelector
    );
    if (fromTextarea <= 0) {
      failures.push(`${label}: wheel over textarea did not chain scroll to panel (scrollTop=${fromTextarea})`);
    }
    await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (el) el.scrollTop = 0;
    }, scrollerSelector);
    await waitDomCommit(page);
  }

  await page.mouse.move(init.cx, init.cy);
  let currentTop = 0;
  for (let step = 0; step < 12; step += 1) {
    const prevTop = currentTop;
    await page.mouse.wheel(0, 220);
    await waitForWheelScroll(page, scrollerSelector, 360, prevTop + 1);
    const state = await page.evaluate(
      (sel) => {
        const el = document.querySelector(sel);
        return {
          scrollTop: el?.scrollTop ?? 0,
          max: el ? Math.max(0, el.scrollHeight - el.clientHeight) : 0
        };
      },
      scrollerSelector
    );
    currentTop = state.scrollTop;
    if (currentTop >= state.max - 2) {
      break;
    }
  }

  const finalState = await page.evaluate(
    (sel) => {
      const el = document.querySelector(sel);
      const panel = document.querySelector('[data-session-panel]');
      return {
        scrollTop: Math.round(el?.scrollTop ?? 0),
        maxScroll: el ? Math.max(0, Math.round(el.scrollHeight - el.clientHeight)) : 0,
        afterSession: panel?.getAttribute('data-session-panel') ?? '',
        afterWindowY: Math.round(window.scrollY)
      };
    },
    scrollerSelector
  );

  const reachedBottom = finalState.scrollTop >= finalState.maxScroll - 2;
  if (!reachedBottom) {
    failures.push(
      `${label}: fixed panel-center wheel did not reach bottom (scrollTop=${finalState.scrollTop} < max=${finalState.maxScroll})`
    );
  }
  if (
    finalState.afterSession !== init.beforeSession ||
    Math.abs(finalState.afterWindowY - init.beforeWindowY) > 1
  ) {
    failures.push(
      `${label}: panel wheel leaked scroll to background (${init.beforeWindowY} -> ${finalState.afterWindowY})`
    );
  }

  return { failures, scrollTop: finalState.scrollTop, maxScroll: finalState.maxScroll, reachedBottom };
}

async function sampleRackCanvasRgb(page) {
  return page.evaluate(() => {
    const stage = document.querySelector('[data-stage-canvas]');
    const glCanvas = document.querySelector('[data-stage-canvas] canvas');
    const raw = stage?.dataset.rackScreenBounds ?? '';
    if (!(glCanvas instanceof HTMLCanvasElement) || !raw) {
      return null;
    }
    const rb = JSON.parse(raw);
    const scaleX = glCanvas.width / Math.max(1, glCanvas.clientWidth);
    const scaleY = glCanvas.height / Math.max(1, glCanvas.clientHeight);
    const sx = Math.max(0, Math.floor(rb.minX * scaleX));
    const sy = Math.max(0, Math.floor(rb.minY * scaleY));
    const sw = Math.max(1, Math.min(glCanvas.width - sx, Math.ceil((rb.maxX - rb.minX) * scaleX)));
    const sh = Math.max(1, Math.min(glCanvas.height - sy, Math.ceil((rb.maxY - rb.minY) * scaleY)));
    const off = document.createElement('canvas');
    off.width = 160;
    off.height = 160;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.clearRect(0, 0, 160, 160);
    ctx.drawImage(glCanvas, sx, sy, sw, sh, 0, 0, 160, 160);
    return Array.from(ctx.getImageData(0, 0, 160, 160).data);
  });
}

async function auditCanvasRetinaDpr(page, label) {
  return page.evaluate((scope) => {
    const glCanvas = document.querySelector('[data-stage-canvas] canvas');
    if (!(glCanvas instanceof HTMLCanvasElement)) {
      return { failures: [`${scope}: missing WebGL canvas`], width: 0, height: 0, dpr: 0 };
    }
    const failures = [];
    const imageRendering = getComputedStyle(glCanvas).imageRendering;
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
    const minW = Math.floor(glCanvas.clientWidth * dpr) - 2;
    const minH = Math.floor(glCanvas.clientHeight * dpr) - 2;
    if (imageRendering === 'pixelated') {
      failures.push(`${scope}: canvas image-rendering must not be pixelated`);
    }
    if (glCanvas.width < minW || glCanvas.height < minH) {
      failures.push(
        `${scope}: canvas backing resolution ${glCanvas.width}x${glCanvas.height} < expected ${minW}x${minH} (dpr=${dpr})`
      );
    }
    return { failures, width: glCanvas.width, height: glCanvas.height, dpr };
  }, label);
}

async function waitForStageSettle(page, expectedCode, expectedExpanded) {
  await page.evaluate(
    ({ code, expanded }) =>
      new Promise((resolve) => {
        const deadline = performance.now() + 1400;
        const tick = () => {
          const header = document.querySelector('header');
          const panel = document.querySelector('[data-session-panel]');
          const stage = document.querySelector('[data-stage-canvas]');
          const currentCode = panel?.getAttribute('data-session-panel') ?? '';
          const currentExpanded = panel?.getAttribute('data-mobile-expanded') === 'true';
          const stageSession = stage?.dataset.stageSession ?? '';
          const minYRaw = stage?.dataset.stageMinY ?? '';
          const maxYRaw = stage?.dataset.stageMaxY ?? '';
          const offsetYRaw = stage?.dataset.viewOffsetY ?? '';

          if (
            header &&
            panel &&
            currentCode === code &&
            currentExpanded === expanded &&
            stageSession === code &&
            minYRaw !== '' &&
            maxYRaw !== '' &&
            offsetYRaw !== ''
          ) {
            const offsetY = Number(offsetYRaw);
            const headerBottom = header.getBoundingClientRect().bottom;
            const sheetTop = panel.getBoundingClientRect().top;
            const stageTop = Math.round(headerBottom + 16);
            const stageBottom = Math.max(stageTop + 80, Math.round(sheetTop - 16));
            const expectedOffsetY = Math.round(window.innerHeight * 0.5 - (stageTop + stageBottom) * 0.5);

            if (Math.abs(offsetY - expectedOffsetY) <= 2) {
              resolve();
              return;
            }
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

async function auditDomAndPixels(page, scopeLabel, checkStageBounds) {
  return page.evaluate(
    ({ label, checkStage }) => {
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
      let cornerAlpha = null;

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
            cornerAlpha = data[(2 * vw + 2) * 4 + 3] ?? 0;

            for (let y = 0; y < vh; y += 1) {
              let run = 0;
              let maxRun = 0;
              let total = 0;
              for (let x = 4; x < vw - 4; x += 1) {
                const alpha = data[(y * vw + x) * 4 + 3] ?? 0;
                if (alpha > 16) {
                  run += 1;
                  total += 1;
                  if (run > maxRun) maxRun = run;
                } else {
                  run = 0;
                }
              }
              if (maxRun >= 3 && total >= 4) {
                if (objTopY === null) objTopY = y;
                objBottomY = y;
              }
            }
          }
        }

        if (cornerAlpha !== 0) {
          failures.push(`${label}: WebGL canvas corner alpha (${cornerAlpha}) !== 0 (expected transparent canvas)`);
        }
        if (objTopY === null || objBottomY === null) {
          failures.push(`${label}: no 3D server rack pixels detected on transparent WebGL canvas`);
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
        cornerAlpha
      };
    },
    { label: scopeLabel, checkStage: checkStageBounds }
  );
}

const chromePath = findChromeBinary();
const liveUrl = (process.env.VERIFY_LIVE_URL ?? '').trim();
const saveShotsDir = (process.env.SAVE_SCREENSHOTS_DIR ?? '').trim();
if (saveShotsDir) {
  mkdirSync(saveShotsDir, { recursive: true });
}

async function verifyMobileViewport(
  browser,
  vp,
  targetUrl,
  isLive,
  shotsDir,
  prefix,
  startIdx = 0,
  endIdx = SESSION_STOPS.length,
  runExtras = true
) {
  const failures = [];
  const rows = [];

  const context = await browser.newContext({
    viewport: vp,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce'
  });
  try {
    const page = await context.newPage();

    if (!isLive) {
      await page.route(
        (url) => url.hostname !== '127.0.0.1' && url.hostname !== 'localhost',
        (route) => route.abort()
      );
    }

    await page.goto(targetUrl, { waitUntil: isLive ? 'networkidle' : 'domcontentloaded' });
    await page.locator('[data-session-panel]').waitFor({ timeout: 10000 });

    for (let idx = startIdx; idx < endIdx; idx += 1) {
      const code = String(idx + 1).padStart(2, '0');
      const stop = SESSION_STOPS[idx];
      await page.evaluate((p) => {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({ top: Math.round(p * maxScroll), behavior: 'instant' });
      }, stop);
      await waitForStageSettle(page, code, false);

      const peekLabel = `${vp.width}x${vp.height} L${code} Peek`;
      const peekAudit = await auditDomAndPixels(page, peekLabel, true);
      failures.push(...peekAudit.failures);

      if (shotsDir) {
        if (idx === 0) {
          await page.screenshot({
            animations: 'disabled',
            path: path.join(shotsDir, `${prefix}-${vp.width}x${vp.height}-s${code}-peek.png`)
          });
        } else if (vp.width === 390 && idx === 5) {
          await page.screenshot({
            animations: 'disabled',
            path: path.join(shotsDir, `${prefix}-390x664-s06-hotswap-peek.png`)
          });
        } else if (vp.width === 390 && idx === 7) {
          await page.getByRole('button', { name: 'X-RAY' }).click();
          await waitDomCommit(page);
          await waitForStageSettle(page, code, false);
          await page.screenshot({
            animations: 'disabled',
            path: path.join(shotsDir, `${prefix}-390x664-s08-xray.png`)
          });
          await page.getByRole('button', { name: 'X-RAY' }).click();
          await waitDomCommit(page);
          await waitForStageSettle(page, code, false);
        } else if (vp.width === 360 && idx === 8) {
          await page.screenshot({
            animations: 'disabled',
            path: path.join(shotsDir, `${prefix}-360x640-s09-hotswap-peek.png`)
          });
        }
      }

      rows.push({
        vp: `${vp.width}x${vp.height}`,
        layer: `L${code}`,
        state: 'Peek',
        headerBottom: peekAudit.headerBottom,
        sheetTop: peekAudit.sheetTop,
        objTopY: peekAudit.objTopY,
        gapHdr: peekAudit.gapHdr,
        objBottomY: peekAudit.objBottomY,
        gapSheet: peekAudit.gapSheet,
        stageMinY: peekAudit.stageMinY,
        stageMaxY: peekAudit.stageMaxY
      });

      await page.evaluate(() => {
        const btn = document.querySelector('[data-session-panel] button[aria-expanded]');
        if (btn instanceof HTMLElement) btn.click();
      });
      await waitForStageSettle(page, code, true);

      const expLabel = `${vp.width}x${vp.height} L${code} Expanded`;
      const expAudit = await auditDomAndPixels(page, expLabel, true);
      if (!expAudit.expanded) {
        failures.push(`${expLabel}: sheet did not enter expanded state`);
      }
      failures.push(...expAudit.failures);

      if (shotsDir && ((vp.width === 390 && idx === 13) || (vp.width === 360 && idx === 15))) {
        await page.screenshot({
          animations: 'disabled',
          path: path.join(shotsDir, `${prefix}-${vp.width}x${vp.height}-s${code}-expanded.png`)
        });
      }

      rows.push({
        vp: `${vp.width}x${vp.height}`,
        layer: `L${code}`,
        state: 'Expanded',
        headerBottom: expAudit.headerBottom,
        sheetTop: expAudit.sheetTop,
        objTopY: expAudit.objTopY,
        gapHdr: expAudit.gapHdr,
        objBottomY: expAudit.objBottomY,
        gapSheet: expAudit.gapSheet,
        stageMinY: expAudit.stageMinY,
        stageMaxY: expAudit.stageMaxY
      });

      if (idx === endIdx - 1) {
        await page.evaluate(() => {
          const btn = document.querySelector('[data-session-panel] button[aria-expanded]');
          if (btn instanceof HTMLElement) btn.click();
        });
        await waitDomCommit(page);
      }
    }

    if (runExtras) {
      await page.evaluate(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
      await waitForStageSettle(page, '01', false);
      await page.getByRole('button', { name: 'EXPLODE' }).click();
      await waitDomCommit(page);
      await waitForStageSettle(page, '01', false);
      const explodeLabel = `${vp.width}x${vp.height} EXPLODE Peek`;
      const explodeAudit = await auditDomAndPixels(page, explodeLabel, true);
      failures.push(...explodeAudit.failures);
      rows.push({
        vp: `${vp.width}x${vp.height}`,
        layer: 'EXPLODE',
        state: 'Peek',
        headerBottom: explodeAudit.headerBottom,
        sheetTop: explodeAudit.sheetTop,
        objTopY: explodeAudit.objTopY,
        gapHdr: explodeAudit.gapHdr,
        objBottomY: explodeAudit.objBottomY,
        gapSheet: explodeAudit.gapSheet,
        stageMinY: explodeAudit.stageMinY,
        stageMaxY: explodeAudit.stageMaxY
      });
      if (shotsDir && vp.width === 390) {
        await page.screenshot({
          animations: 'disabled',
          path: path.join(shotsDir, `${prefix}-390x664-explode-peek.png`)
        });
      }
      await page.getByRole('button', { name: 'EXPLODE' }).click();
      await waitDomCommit(page);

      await page.getByRole('button', { name: /Ask \/ Connect/i }).click();
      await page.locator('[role="dialog"]').waitFor({ timeout: 5000 });
      for (const tabName of ['Ask', 'Request CV', 'Direct Contact']) {
        await page.getByRole('tab', { name: tabName, exact: true }).click();
        await waitDomCommit(page);
        const tabAudit = await auditDomAndPixels(page, `${vp.width}x${vp.height} Dialog:${tabName}`, false);
        failures.push(...tabAudit.failures);
        if (tabName === 'Request CV' && vp.width === 390) {
          await page.locator('#dialog-role-input').fill('Senior Backend Engineer');
          await page
            .locator('#dialog-jd-input')
            .fill(
              'Seeking a Senior Distributed Systems Engineer experienced in .NET, Golang gRPC, Node.js, PostgreSQL multi-tenancy, Kubernetes, and Hybrid RAG.'
            );
          await page.getByRole('button', { name: /Generate & Download A4 PDF/i }).click();
          await page.locator('iframe[title="A4 CV PDF Preview"]').waitFor({ timeout: 15000 });
          await waitDomCommit(page);
          const cvMobileRes = await wheelPanelToBottom(
            page,
            '[data-dialog-scroll="cv"]',
            '#dialog-jd-input',
            `${vp.width}x${vp.height} Dialog:Request CV`
          );
          failures.push(...cvMobileRes.failures);
          if (shotsDir) {
            await page.evaluate(
              () =>
                new Promise((resolve) => {
                  window.setTimeout(resolve, 450);
                })
            );
            await page.screenshot({
              animations: 'disabled',
              path: path.join(shotsDir, `${prefix}-390x664-cv-scrolled-bottom.png`)
            });
          }
        }
        if (tabName === 'Direct Contact') {
          const contactRes = await wheelPanelToBottom(
            page,
            '[data-dialog-scroll="contact"]',
            '#dialog-contact-message',
            `${vp.width}x${vp.height} Dialog:Direct Contact`
          );
          failures.push(...contactRes.failures);
        }
      }
      await page.getByRole('button', { name: 'Close dialog' }).click();
      await waitDomCommit(page);
    }
  } finally {
    await context.close();
  }

  return { failures, rows };
}

async function verifyDesktopRetinaDpr(browser, targetUrl, isLive) {
  const failures = [];
  let canvasRes = '';
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce'
  });
  try {
    const page = await context.newPage();
    if (!isLive) {
      await page.route(
        (url) => url.hostname !== '127.0.0.1' && url.hostname !== 'localhost',
        (route) => route.abort()
      );
    }
    await page.goto(targetUrl, { waitUntil: isLive ? 'networkidle' : 'domcontentloaded' });
    await page.locator('[data-session-panel]').waitFor({ timeout: 10000 });
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          const deadline = performance.now() + 3000;
          const tick = () => {
            const stage = document.querySelector('[data-stage-canvas]');
            const canvas = document.querySelector('[data-stage-canvas] canvas');
            if (
              (stage?.dataset.stageSession === '01' && canvas && canvas.width > 1000) ||
              performance.now() >= deadline
            ) {
              window.requestAnimationFrame(() => resolve());
              return;
            }
            window.requestAnimationFrame(tick);
          };
          window.requestAnimationFrame(tick);
        })
    );
    const check01 = await auditCanvasRetinaDpr(page, 'desktop retina bay 01');
    failures.push(...check01.failures);
    canvasRes = `${check01.width}x${check01.height}@${check01.dpr}x`;

    await page.evaluate((p) => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: Math.round(p * maxScroll), behavior: 'instant' });
    }, SESSION_STOPS[7]);
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          const deadline = performance.now() + 900;
          const tick = () => {
            const stage = document.querySelector('[data-stage-canvas]');
            if (stage?.dataset.stageSession === '08' || performance.now() >= deadline) {
              window.requestAnimationFrame(() => resolve());
              return;
            }
            window.requestAnimationFrame(tick);
          };
          window.requestAnimationFrame(tick);
        })
    );
    const check08 = await auditCanvasRetinaDpr(page, 'desktop retina bay 08');
    failures.push(...check08.failures);
    canvasRes = `${check08.width}x${check08.height}@${check08.dpr}x`;
  } finally {
    await context.close();
  }
  return { failures, canvasRes };
}

async function verifyDesktopTourRange(
  browser,
  targetUrl,
  isLive,
  shotsDir,
  prefix,
  startIdx = 0,
  endIdx = SESSION_STOPS.length,
  runExplodeXray = true,
  runIdle = true
) {
  const failures = [];
  const camPoints = [];
  const distinctKeys = new Set();
  let minActiveSledZ = Number.POSITIVE_INFINITY;
  let minCorridorGap = Number.POSITIVE_INFINITY;
  let maxRackRight = 0;
  let idleDraws = -1;
  let xrayDiffPct = 0;

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: shotsDir ? 2 : 1,
    reducedMotion: 'reduce'
  });
  try {
    const page = await context.newPage();
    if (!isLive) {
      await page.route(
        (url) => url.hostname !== '127.0.0.1' && url.hostname !== 'localhost',
        (route) => route.abort()
      );
    }

    await page.goto(targetUrl, { waitUntil: isLive ? 'networkidle' : 'domcontentloaded' });
    await page.locator('[data-session-panel]').waitFor({ timeout: 10000 });
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
        })
    );

    const desktopErrors = [];
    page.on('pageerror', (err) => desktopErrors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        desktopErrors.push(`console.error: ${msg.text()}`);
      }
    });

    const desktopShotNames = new Map([
      [0, 's01-rack-overview'],
      [2, 's03-dotnet-hotswap'],
      [5, 's06-nvme-hotswap'],
      [8, 's09-jt808-hotswap'],
      [11, 's12-rag-hotswap'],
      [15, 's16-rack-synthesis']
    ]);

    for (let idx = startIdx; idx < endIdx; idx += 1) {
      const code = String(idx + 1).padStart(2, '0');
      const stop = SESSION_STOPS[idx];
      await page.evaluate((p) => {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({ top: Math.round(p * maxScroll), behavior: 'instant' });
      }, stop);

      const telemetry = await page.evaluate(
        (expectedCode) =>
          new Promise((resolve) => {
            const deadline = performance.now() + 900;
            const tick = () => {
              const stage = document.querySelector('[data-stage-canvas]');
              const panel = document.querySelector('[data-session-panel]');
              const curCode = panel?.getAttribute('data-session-panel') ?? '';
              const stageCode = stage?.dataset.stageSession ?? '';
              const camPos = stage?.dataset.camPos ?? '';
              const camLook = stage?.dataset.camLook ?? '';
              const activeSledZ = stage?.dataset.activeSledZ ?? '';
              const rackBoundsRaw = stage?.dataset.rackScreenBounds ?? '';
              const articleRight = panel ? Math.round(panel.getBoundingClientRect().right) : 0;
              if (curCode === expectedCode && stageCode === expectedCode && camPos && camLook && rackBoundsRaw) {
                resolve({ camPos, camLook, activeSledZ, rackBoundsRaw, articleRight });
                return;
              }
              if (performance.now() >= deadline) {
                resolve({ camPos, camLook, activeSledZ, rackBoundsRaw, articleRight });
                return;
              }
              window.requestAnimationFrame(tick);
            };
            window.requestAnimationFrame(tick);
          }),
        code
      );

      const coords = telemetry.camPos.split(',').map(Number);
      if (coords.length === 3 && coords.every((n) => Number.isFinite(n))) {
        camPoints.push(coords);
        distinctKeys.add(coords.map((n) => Math.round(n * 4) / 4).join(','));
      } else {
        failures.push(`desktop: missing data-cam-pos telemetry on bay ${code}`);
      }

      if (telemetry.rackBoundsRaw) {
        const rb = JSON.parse(telemetry.rackBoundsRaw);
        const gap = rb.minX - telemetry.articleRight;
        if (gap < minCorridorGap) minCorridorGap = gap;
        if (rb.maxX > maxRackRight) maxRackRight = rb.maxX;
        if (rb.minX < telemetry.articleRight + 24) {
          failures.push(
            `desktop: bay ${code} rack minX (${rb.minX}) < article.right + 24 (${telemetry.articleRight + 24})`
          );
        }
        if (rb.maxX > 1440 - 20) {
          failures.push(`desktop: bay ${code} rack maxX (${rb.maxX}) > 1420`);
        }
      } else {
        failures.push(`desktop: missing data-rack-screen-bounds on bay ${code}`);
      }

      if (idx >= 1 && idx <= 14) {
        const sledZ = Number(telemetry.activeSledZ);
        if (!Number.isFinite(sledZ) || sledZ < 0.4) {
          failures.push(`desktop: hot-swap slide-out data-active-sled-z (${telemetry.activeSledZ}) < 0.4 on bay ${code}`);
        } else if (sledZ < minActiveSledZ) {
          minActiveSledZ = sledZ;
        }
      }

      const shotTag = desktopShotNames.get(idx);
      if (shotsDir && shotTag) {
        await page.screenshot({
          animations: 'disabled',
          path: path.join(shotsDir, `${prefix}-1440x900-${shotTag}.png`)
        });
      }
    }

    if (runIdle) {
      await waitDomCommit(page);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((resolve) => window.setTimeout(resolve, 150));
      });
      const drawBefore = await page.evaluate(() => {
        const stage = document.querySelector('[data-stage-canvas]');
        return Number(stage?.dataset.drawCount ?? '0');
      });
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            window.setTimeout(resolve, 450);
          })
      );
      const drawAfter = await page.evaluate(() => {
        const stage = document.querySelector('[data-stage-canvas]');
        return Number(stage?.dataset.drawCount ?? '0');
      });
      idleDraws = drawAfter - drawBefore;
      if (idleDraws !== 0) {
        failures.push(`desktop: frameloop="demand" drew ${idleDraws} idle frames while static`);
      }
    }

    if (runExplodeXray) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await waitDomCommit(page);
      await page.getByRole('button', { name: 'EXPLODE' }).click();
      await waitDomCommit(page);
      const explodeCorridor = await page.evaluate(() => {
        const stage = document.querySelector('[data-stage-canvas]');
        const panel = document.querySelector('[data-session-panel]');
        const raw = stage?.dataset.rackScreenBounds ?? '';
        return {
          rb: raw ? JSON.parse(raw) : null,
          articleRight: panel ? Math.round(panel.getBoundingClientRect().right) : 0
        };
      });
      if (explodeCorridor.rb) {
        const gap = explodeCorridor.rb.minX - explodeCorridor.articleRight;
        if (gap < minCorridorGap) minCorridorGap = gap;
        if (explodeCorridor.rb.maxX > maxRackRight) maxRackRight = explodeCorridor.rb.maxX;
        if (explodeCorridor.rb.minX < explodeCorridor.articleRight + 24) {
          failures.push(
            `desktop: EXPLODE rack minX (${explodeCorridor.rb.minX}) < article.right + 24 (${explodeCorridor.articleRight + 24})`
          );
        }
        if (explodeCorridor.rb.maxX > 1440 - 20) {
          failures.push(`desktop: EXPLODE rack maxX (${explodeCorridor.rb.maxX}) > 1420`);
        }
      }
      if (shotsDir) {
        await page.screenshot({
          animations: 'disabled',
          path: path.join(shotsDir, `${prefix}-1440x900-explode.png`)
        });
      }
      await page.getByRole('button', { name: 'EXPLODE' }).click();
      await waitDomCommit(page);

      await page.evaluate((p) => {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({ top: Math.round(p * maxScroll), behavior: 'instant' });
      }, SESSION_STOPS[7]);
      await waitDomCommit(page);
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
          })
      );
      const beforeXray = await sampleRackCanvasRgb(page);
      await page.getByRole('button', { name: 'X-RAY' }).click();
      await waitDomCommit(page);
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
          })
      );
      const afterXray = await sampleRackCanvasRgb(page);
      if (beforeXray && afterXray && beforeXray.length === afterXray.length) {
        let rackPixels = 0;
        let changedPixels = 0;
        for (let i = 0; i < beforeXray.length; i += 4) {
          if ((beforeXray[i + 3] ?? 0) > 10 || (afterXray[i + 3] ?? 0) > 10) {
            rackPixels += 1;
            const delta =
              Math.abs((beforeXray[i] ?? 0) - (afterXray[i] ?? 0)) +
              Math.abs((beforeXray[i + 1] ?? 0) - (afterXray[i + 1] ?? 0)) +
              Math.abs((beforeXray[i + 2] ?? 0) - (afterXray[i + 2] ?? 0));
            if (delta >= 24) {
              changedPixels += 1;
            }
          }
        }
        xrayDiffPct = rackPixels > 0 ? Number(((changedPixels / rackPixels) * 100).toFixed(2)) : 0;
        if (xrayDiffPct < 15) {
          failures.push(`desktop: bay 08 X-RAY rack pixel delta (${xrayDiffPct}%) < 15%`);
        }
      } else {
        failures.push('desktop: failed to sample WebGL canvas before/after X-RAY on bay 08');
      }
      if (shotsDir) {
        await page.screenshot({
          animations: 'disabled',
          path: path.join(shotsDir, `${prefix}-1440x900-s08-xray.png`)
        });
        await page.screenshot({
          animations: 'disabled',
          path: path.join(shotsDir, `${prefix}-1440x900-xray.png`)
        });
      }
      await page.getByRole('button', { name: 'X-RAY' }).click();
      await waitDomCommit(page);
    }

    if (desktopErrors.length > 0) {
      failures.push(...desktopErrors.map((e) => `desktop: runtime error (${e})`));
    }
  } finally {
    await context.close();
  }

  return {
    failures,
    camPoints,
    distinctKeys: Array.from(distinctKeys),
    minActiveSledZ,
    minCorridorGap,
    maxRackRight,
    idleDraws,
    xrayDiffPct
  };
}

function mergeDesktopTourParts(parts, minTravel = 20, minWaypoints = 12) {
  const failures = parts.flatMap((part) => part.failures);
  const camPoints = parts.flatMap((part) => part.camPoints);
  const distinctKeys = new Set(parts.flatMap((part) => part.distinctKeys));
  let totalTravel = 0;
  for (let i = 1; i < camPoints.length; i += 1) {
    const a = camPoints[i - 1];
    const b = camPoints[i];
    totalTravel += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  const totalCameraTravel = Number(totalTravel.toFixed(2));
  const distinctWaypoints = distinctKeys.size;
  if (totalCameraTravel < minTravel) {
    failures.push(`desktop: guided camera tour travel (${totalCameraTravel}) < ${minTravel} world units`);
  }
  if (distinctWaypoints < minWaypoints) {
    failures.push(`desktop: distinct bay camera waypoints (${distinctWaypoints}) < ${minWaypoints}`);
  }
  const activeSleds = parts.map((p) => p.minActiveSledZ).filter((v) => Number.isFinite(v));
  const corridorGaps = parts.map((p) => p.minCorridorGap).filter((v) => Number.isFinite(v));
  const idlePart = parts.find((p) => p.idleDraws >= 0);
  const xrayPart = parts.find((p) => p.xrayDiffPct > 0);
  return {
    failures,
    meta: {
      totalCameraTravel,
      distinctWaypoints,
      activeSledZ: activeSleds.length ? Number(Math.min(...activeSleds).toFixed(3)) : 0,
      idleDraws: idlePart ? idlePart.idleDraws : -1,
      minCorridorGap: corridorGaps.length ? Math.min(...corridorGaps) : 0,
      maxRackRight: Math.max(...parts.map((p) => p.maxRackRight), 0),
      xrayDiffPct: xrayPart ? xrayPart.xrayDiffPct : 0
    }
  };
}

async function verifyDesktopFlows(browser, targetUrl, isLive, shotsDir, prefix, mockRequests) {
  const failures = [];
  const meta = {
    title: '',
    faviconStatus: 0,
    faviconContentType: '',
    dockCount: 0,
    cornerAlpha: null,
    askWheelScrollTop: 0,
    cvWheelScrollTop: 0,
    cvReachedBottom: false,
    contactReachedBottom: false,
    persistedSessionKey: '',
    turn2ThreadIdSent: '',
    reloadedMessagesCount: 0,
    resetCleared: false
  };

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: shotsDir ? 2 : 1,
    reducedMotion: 'reduce',
    acceptDownloads: true
  });
  try {
    const page = await context.newPage();

    const outboundThreadIds = [];
    page.on('request', (req) => {
      if (req.method() === 'POST' && req.url().includes('/copilot.v1.ChatService/Stream')) {
        const postBuf = req.postDataBuffer();
        if (postBuf) {
          outboundThreadIds.push(parseRequestThreadId(postBuf));
        }
      }
    });

    if (!isLive) {
      await page.route(
        (url) => url.hostname !== '127.0.0.1' && url.hostname !== 'localhost',
        (route) => route.abort()
      );
    }

    await page.goto(targetUrl, { waitUntil: isLive ? 'networkidle' : 'domcontentloaded' });
    await page.locator('[data-session-panel]').waitFor({ timeout: 10000 });
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
        })
    );

    const faviconHref = await page.evaluate(
      () => document.querySelector('link[rel="icon"]')?.getAttribute('href') ?? '/favicon.svg'
    );
    const faviconResp = await page.request.get(new URL(faviconHref, targetUrl).href);
    meta.faviconStatus = faviconResp.status();
    meta.faviconContentType = faviconResp.headers()['content-type'] ?? '';
    const faviconText = await faviconResp.text();
    if (meta.faviconStatus !== 200) {
      failures.push(`desktop: ${faviconHref} returned HTTP ${meta.faviconStatus}`);
    }
    if (!meta.faviconContentType.toLowerCase().includes('image/svg+xml')) {
      failures.push(`desktop: ${faviconHref} content-type "${meta.faviconContentType}" missing image/svg+xml`);
    }
    if (
      !faviconText.includes('#09090b') ||
      !faviconText.includes('#f4f4f5') ||
      !faviconText.includes('#a78bfa') ||
      !faviconText.includes('<circle') ||
      !faviconText.includes('<path')
    ) {
      failures.push(`desktop: ${faviconHref} missing required stroke profile SVG elements or hexbox palette`);
    }

    const desktopCheck = await page.evaluate(() => {
      const errs = [];
      const title = document.title;
      if (!title.startsWith('Profile')) {
        errs.push(`desktop: document.title "${title}" does not start with "Profile"`);
      }

      const rootStyle = getComputedStyle(document.documentElement);
      const tBg = rootStyle.getPropertyValue('--t-bg').trim().toLowerCase();
      const tPrimary = rootStyle.getPropertyValue('--t-primary').trim().toLowerCase();
      if (tBg !== '#09090b') {
        errs.push(`desktop: --t-bg expected #09090b, got "${tBg}"`);
      }
      if (tPrimary !== '#8b5cf6') {
        errs.push(`desktop: --t-primary expected #8b5cf6, got "${tPrimary}"`);
      }

      const dotGrid = document.querySelector('.dot-grid');
      if (!dotGrid || !getComputedStyle(dotGrid).backgroundImage.includes('radial-gradient')) {
        errs.push('desktop: .dot-grid radial-gradient background missing');
      }

      let cornerAlpha = null;
      const glCanvas = document.querySelector('[data-stage-canvas] canvas');
      if (glCanvas instanceof HTMLCanvasElement) {
        const off = document.createElement('canvas');
        off.width = 16;
        off.height = 16;
        const ctx = off.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.clearRect(0, 0, 16, 16);
          ctx.drawImage(glCanvas, 0, 0, 16, 16, 0, 0, 16, 16);
          cornerAlpha = ctx.getImageData(2, 2, 1, 1).data[3] ?? null;
        }
      }
      if (cornerAlpha !== 0) {
        errs.push(`desktop: WebGL canvas corner alpha expected 0, got ${cornerAlpha}`);
      }

      const dockBtns = Array.from(document.querySelectorAll('[data-layer-btn]'));
      if (dockBtns.length !== 16) {
        errs.push(`desktop: expected 16 dock buttons, found ${dockBtns.length}`);
      }
      const dockCodes = dockBtns.map((b) => b.getAttribute('data-layer-btn'));
      for (let i = 1; i <= 16; i += 1) {
        const code = String(i).padStart(2, '0');
        if (!dockCodes.includes(code)) {
          errs.push(`desktop: missing dock button ${code}`);
        }
      }
      for (const btn of dockBtns) {
        const rect = btn.getBoundingClientRect();
        if (rect.width < 16 || rect.height < 16 || rect.right > window.innerWidth) {
          errs.push(`desktop: dock button ${btn.getAttribute('data-layer-btn')} hidden or overflowing`);
        }
      }
      if (document.documentElement.scrollWidth > window.innerWidth) {
        errs.push(`desktop: horizontal overflow ${document.documentElement.scrollWidth} > ${window.innerWidth}`);
      }

      const amberRgb = 'rgb(217, 119, 6)';
      for (const el of Array.from(document.querySelectorAll('header, nav, article, svg *'))) {
        const s = getComputedStyle(el);
        const vals = [s.color, s.backgroundColor, s.borderColor, s.borderLeftColor, s.stroke, s.fill];
        if (vals.some((v) => v && v.includes(amberRgb))) {
          errs.push(`desktop: forbidden #D97706 / ${amberRgb} detected on <${el.tagName.toLowerCase()}>`);
          break;
        }
      }

      return { errs, title, dockCount: dockBtns.length, cornerAlpha };
    });

    failures.push(...desktopCheck.errs);
    meta.title = desktopCheck.title;
    meta.dockCount = desktopCheck.dockCount;
    meta.cornerAlpha = desktopCheck.cornerAlpha;

    await page.getByRole('button', { name: /Ask \/ Connect/i }).click();
    await page.locator('[role="dialog"]').waitFor({ timeout: 5000 });

    const scrollbarAudit = await page.evaluate(() => {
      const chatEl = document.querySelector('[data-chat-messages]');
      const docScheme = getComputedStyle(document.documentElement).colorScheme;
      const chatStyle = chatEl ? getComputedStyle(chatEl) : null;
      const webkitWidth = chatEl ? getComputedStyle(chatEl, '::-webkit-scrollbar').width : '';
      return {
        docScheme,
        scrollbarWidth: chatStyle?.scrollbarWidth ?? '',
        scrollbarColor: chatStyle?.scrollbarColor ?? '',
        webkitWidth
      };
    });
    if (scrollbarAudit.docScheme !== 'dark') {
      failures.push(`desktop: documentElement colorScheme expected "dark", got "${scrollbarAudit.docScheme}"`);
    }
    if (scrollbarAudit.scrollbarWidth !== 'thin') {
      failures.push(`desktop: chat scrollbarWidth expected "thin", got "${scrollbarAudit.scrollbarWidth}"`);
    }
    if (scrollbarAudit.scrollbarColor.includes('255, 255, 255')) {
      failures.push(`desktop: chat scrollbarColor contains white ("${scrollbarAudit.scrollbarColor}")`);
    }
    if (scrollbarAudit.webkitWidth !== '6px') {
      failures.push(`desktop: chat ::-webkit-scrollbar width expected "6px", got "${scrollbarAudit.webkitWidth}"`);
    }

    await page
      .locator('#dialog-ask-input')
      .fill(
        'Provide a detailed multi-bullet breakdown of Vu Vo Hoang production architecture across .NET, Golang, Multi-Tenant POS, IoT JT808, and Hybrid RAG.'
      );
    await page.getByRole('button', { name: /^Send$/i }).click();

    await page.waitForFunction(
      () => {
        const raw = window.localStorage.getItem('profile.chat.session.v1');
        if (!raw) return false;
        try {
          const parsed = JSON.parse(raw);
          const msgs = Array.isArray(parsed.messages) ? parsed.messages : [];
          const last = msgs[msgs.length - 1];
          return Boolean(
            parsed.sessionKey &&
              msgs.length >= 3 &&
              last &&
              last.role === 'assistant' &&
              typeof last.text === 'string' &&
              last.text.trim().length > 10
          );
        } catch {
          return false;
        }
      },
      undefined,
      { timeout: isLive ? 45000 : 10000 }
    );

    const savedAfterTurn1 = await page.evaluate(() => {
      const raw = window.localStorage.getItem('profile.chat.session.v1');
      return raw ? JSON.parse(raw) : null;
    });
    if (!savedAfterTurn1?.sessionKey) {
      failures.push('desktop: chat turn 1 did not persist sessionKey in localStorage');
    } else {
      meta.persistedSessionKey = savedAfterTurn1.sessionKey;
    }

    await page.reload({ waitUntil: isLive ? 'networkidle' : 'domcontentloaded' });
    await page.locator('[data-session-panel]').waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: /Ask \/ Connect/i }).click();
    await page.locator('[role="dialog"]').waitFor({ timeout: 5000 });

    const afterReload = await page.evaluate(() => {
      const raw = window.localStorage.getItem('profile.chat.session.v1');
      const parsed = raw ? JSON.parse(raw) : null;
      const domCount = document.querySelectorAll('[data-chat-messages] [data-chat-role]').length;
      const domText = document.querySelector('[data-chat-messages]')?.textContent ?? '';
      return { parsed, domCount, domText };
    });

    meta.reloadedMessagesCount = afterReload.domCount;
    if (afterReload.domCount < 3 || !afterReload.domText.includes('breakdown of Vu Vo Hoang')) {
      failures.push(`desktop: chat messages did not restore after page.reload() (count=${afterReload.domCount})`);
    }
    if (afterReload.parsed?.sessionKey !== meta.persistedSessionKey) {
      failures.push(
        `desktop: sessionKey changed across reload (${afterReload.parsed?.sessionKey} !== ${meta.persistedSessionKey})`
      );
    }

    if (shotsDir) {
      await page.screenshot({
        animations: 'disabled',
        path: path.join(shotsDir, `${prefix}-1440x900-ask-reloaded.png`)
      });
    }

    const askScrollPre = await page.evaluate(() => {
      const chatEl = document.querySelector('[data-chat-messages]');
      const panel = document.querySelector('[data-session-panel]');
      const rect = chatEl?.getBoundingClientRect();
      return {
        scrollHeight: chatEl?.scrollHeight ?? 0,
        clientHeight: chatEl?.clientHeight ?? 0,
        x: rect ? rect.left + rect.width * 0.5 : 0,
        y: rect ? rect.top + rect.height * 0.5 : 0,
        beforeSession: panel?.getAttribute('data-session-panel') ?? '',
        beforeWindowY: Math.round(window.scrollY)
      };
    });
    if (askScrollPre.scrollHeight <= askScrollPre.clientHeight + 60) {
      failures.push(
        `desktop: Ask chat container did not overflow for wheel scroll check (${askScrollPre.scrollHeight} <= ${askScrollPre.clientHeight} + 60)`
      );
    } else {
      await page.mouse.move(askScrollPre.x, askScrollPre.y);
      await page.mouse.wheel(0, 220);
      await waitForWheelScroll(page, '[data-chat-messages]');
      const askScrollPost = await page.evaluate(() => {
        const chatEl = document.querySelector('[data-chat-messages]');
        const panel = document.querySelector('[data-session-panel]');
        return {
          scrollTop: chatEl?.scrollTop ?? 0,
          afterSession: panel?.getAttribute('data-session-panel') ?? '',
          afterWindowY: Math.round(window.scrollY)
        };
      });
      meta.askWheelScrollTop = Math.round(askScrollPost.scrollTop);
      if (askScrollPost.scrollTop <= 0) {
        failures.push(`desktop: Ask chat wheel did not scroll (scrollTop=${askScrollPost.scrollTop})`);
      }
      if (
        askScrollPost.afterSession !== askScrollPre.beforeSession ||
        Math.abs(askScrollPost.afterWindowY - askScrollPre.beforeWindowY) > 1
      ) {
        failures.push(
          `desktop: Ask chat wheel leaked scroll to background (${askScrollPre.beforeWindowY} -> ${askScrollPost.afterWindowY})`
        );
      }
      if (shotsDir) {
        await page.screenshot({
          animations: 'disabled',
          path: path.join(shotsDir, `${prefix}-1440x900-ask-scrolled-dark-scrollbar.png`)
        });
      }
    }

    await page.locator('#dialog-ask-input').fill('What about Golang experience?');
    await page.getByRole('button', { name: /^Send$/i }).click();

    await page.waitForFunction(
      () => {
        const raw = window.localStorage.getItem('profile.chat.session.v1');
        if (!raw) return false;
        try {
          const parsed = JSON.parse(raw);
          const msgs = Array.isArray(parsed.messages) ? parsed.messages : [];
          const last = msgs[msgs.length - 1];
          return Boolean(
            msgs.length >= 5 &&
              last &&
              last.role === 'assistant' &&
              typeof last.text === 'string' &&
              last.text.trim().length > 10
          );
        } catch {
          return false;
        }
      },
      undefined,
      { timeout: isLive ? 45000 : 10000 }
    );

    const turn2Sent =
      outboundThreadIds[outboundThreadIds.length - 1] ??
      mockRequests[mockRequests.length - 1]?.incomingThreadId ??
      '';
    meta.turn2ThreadIdSent = turn2Sent;
    if (turn2Sent !== meta.persistedSessionKey) {
      failures.push(
        `desktop: follow-up turn 2 did not send persisted sessionKey ("${turn2Sent}" !== "${meta.persistedSessionKey}")`
      );
    }

    await page.locator('[data-new-chat-btn]').click();
    await waitDomCommit(page);
    const afterReset = await page.evaluate(() => ({
      storage: window.localStorage.getItem('profile.chat.session.v1'),
      domCount: document.querySelectorAll('[data-chat-messages] [data-chat-role]').length
    }));
    meta.resetCleared = afterReset.storage === null && afterReset.domCount === 1;
    if (!meta.resetCleared) {
      failures.push(`desktop: New chat button did not reset localStorage and message list (${JSON.stringify(afterReset)})`);
    }

    await page.getByRole('tab', { name: 'Request CV', exact: true }).click();
    await page.locator('#dialog-role-input').fill('Staff Distributed Systems & AI Engineer');
    await page
      .locator('#dialog-jd-input')
      .fill(
        'Seeking a Senior/Staff Distributed Systems Engineer experienced in .NET, Golang gRPC, Node.js TypeScript, PostgreSQL multi-tenancy, Kubernetes, AWS, and Hybrid RAG AI systems.'
      );
    await page.getByRole('button', { name: /Generate & Download A4 PDF/i }).click();
    await page.locator('iframe[title="A4 CV PDF Preview"]').waitFor({ timeout: 15000 });
    await waitDomCommit(page);

    const cvDesktopRes = await wheelPanelToBottom(
      page,
      '[data-dialog-scroll="cv"]',
      '#dialog-jd-input',
      'desktop Dialog:Request CV'
    );
    failures.push(...cvDesktopRes.failures);
    meta.cvWheelScrollTop = cvDesktopRes.scrollTop;
    meta.cvReachedBottom = cvDesktopRes.reachedBottom;

    if (shotsDir) {
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            window.setTimeout(resolve, 450);
          })
      );
      await page.screenshot({
        animations: 'disabled',
        path: path.join(shotsDir, `${prefix}-1440x900-cv-scrolled-bottom.png`)
      });
      await page.screenshot({
        animations: 'disabled',
        path: path.join(shotsDir, `${prefix}-1440x900-cv-preview.png`)
      });
    }

    await page.getByRole('tab', { name: 'Direct Contact', exact: true }).click();
    await waitDomCommit(page);
    const contactDesktopRes = await wheelPanelToBottom(
      page,
      '[data-dialog-scroll="contact"]',
      '#dialog-contact-message',
      'desktop Dialog:Direct Contact'
    );
    failures.push(...contactDesktopRes.failures);
    meta.contactReachedBottom = contactDesktopRes.reachedBottom;

    await page.getByRole('button', { name: 'Close dialog' }).click();
  } finally {
    await context.close();
  }

  return { failures, meta };
}

let staticHandle = null;
let sharedBrowserA = null;
let sharedBrowserB = null;

try {
  let targetUrl = liveUrl;
  let mockRequests = [];
  if (!targetUrl) {
    staticHandle = await startStaticServer();
    targetUrl = staticHandle.url;
    mockRequests = staticHandle.mockRequests;
  }

  const slice = (process.env.VERIFY_SLICE ?? 'all').trim().toLowerCase();
  const singleBrowserSlices = new Set([
    'mobile360-a',
    'mobile360-b',
    'mobile390-a',
    'mobile390-b',
    'desktop-tour-a',
    'desktop-tour-b',
    'desktop-flows',
    'desktop-retina'
  ]);
  const isSingleBrowserSlice = singleBrowserSlices.has(slice);

  if (isSingleBrowserSlice) {
    sharedBrowserA = await chromium.launch({ executablePath: chromePath, headless: true, args: CHROMIUM_ARGS });
  } else {
    [sharedBrowserA, sharedBrowserB] = await Promise.all([
      chromium.launch({ executablePath: chromePath, headless: true, args: CHROMIUM_ARGS }),
      chromium.launch({ executablePath: chromePath, headless: true, args: CHROMIUM_ARGS })
    ]);
  }

  const prefix = liveUrl ? 'live' : 'local';
  const isLive = Boolean(liveUrl);
  let mobileResults = [];
  let desktopTour = { failures: [], meta: null };
  let desktopFlows = { failures: [], meta: null };
  let retinaResult = { failures: [], canvasRes: '' };

  if (slice === 'mobile360-a') {
    mobileResults = [
      await verifyMobileViewport(sharedBrowserA, MOBILE_VIEWPORTS[0], targetUrl, isLive, saveShotsDir, prefix, 0, 9, false)
    ];
  } else if (slice === 'mobile360-b') {
    mobileResults = [
      await verifyMobileViewport(sharedBrowserA, MOBILE_VIEWPORTS[0], targetUrl, isLive, saveShotsDir, prefix, 9, 16, true)
    ];
  } else if (slice === 'mobile390-a') {
    mobileResults = [
      await verifyMobileViewport(sharedBrowserA, MOBILE_VIEWPORTS[1], targetUrl, isLive, saveShotsDir, prefix, 0, 9, false)
    ];
  } else if (slice === 'mobile390-b') {
    mobileResults = [
      await verifyMobileViewport(sharedBrowserA, MOBILE_VIEWPORTS[1], targetUrl, isLive, saveShotsDir, prefix, 9, 16, true)
    ];
  } else if (slice === 'mobile360') {
    mobileResults = await Promise.all([
      verifyMobileViewport(sharedBrowserA, MOBILE_VIEWPORTS[0], targetUrl, isLive, saveShotsDir, prefix, 0, 9, false),
      verifyMobileViewport(sharedBrowserB, MOBILE_VIEWPORTS[0], targetUrl, isLive, saveShotsDir, prefix, 9, 16, true)
    ]);
  } else if (slice === 'mobile390') {
    mobileResults = await Promise.all([
      verifyMobileViewport(sharedBrowserA, MOBILE_VIEWPORTS[1], targetUrl, isLive, saveShotsDir, prefix, 0, 9, false),
      verifyMobileViewport(sharedBrowserB, MOBILE_VIEWPORTS[1], targetUrl, isLive, saveShotsDir, prefix, 9, 16, true)
    ]);
  } else if (slice === 'mobile') {
    mobileResults = await Promise.all([
      verifyMobileViewport(sharedBrowserA, MOBILE_VIEWPORTS[0], targetUrl, isLive, saveShotsDir, prefix),
      verifyMobileViewport(sharedBrowserB, MOBILE_VIEWPORTS[1], targetUrl, isLive, saveShotsDir, prefix)
    ]);
  } else if (slice === 'desktop-tour-a') {
    const partA = await verifyDesktopTourRange(sharedBrowserA, targetUrl, isLive, saveShotsDir, prefix, 0, 8, true, false);
    desktopTour = mergeDesktopTourParts([partA], 10, 6);
  } else if (slice === 'desktop-tour-b') {
    const partB = await verifyDesktopTourRange(sharedBrowserA, targetUrl, isLive, saveShotsDir, prefix, 7, 16, false, true);
    desktopTour = mergeDesktopTourParts([partB], 10, 6);
  } else if (slice === 'desktop-tour') {
    const tourParts = await Promise.all([
      verifyDesktopTourRange(sharedBrowserA, targetUrl, isLive, saveShotsDir, prefix, 0, 8, true, false),
      verifyDesktopTourRange(sharedBrowserB, targetUrl, isLive, saveShotsDir, prefix, 8, 16, false, true)
    ]);
    desktopTour = mergeDesktopTourParts(tourParts);
  } else if (slice === 'desktop-flows') {
    desktopFlows = await verifyDesktopFlows(sharedBrowserA, targetUrl, isLive, saveShotsDir, prefix, mockRequests);
  } else if (slice === 'desktop-retina') {
    retinaResult = await verifyDesktopRetinaDpr(sharedBrowserA, targetUrl, isLive);
  } else if (slice === 'desktop') {
    const [tourPart, flowsRes, retinaRes] = await Promise.all([
      verifyDesktopTourRange(sharedBrowserA, targetUrl, isLive, saveShotsDir, prefix, 0, 16, true, true),
      verifyDesktopFlows(sharedBrowserB, targetUrl, isLive, saveShotsDir, prefix, mockRequests),
      verifyDesktopRetinaDpr(sharedBrowserA, targetUrl, isLive)
    ]);
    desktopTour = mergeDesktopTourParts([tourPart]);
    desktopFlows = flowsRes;
    retinaResult = retinaRes;
  } else {
    const [m360, m390, tourPart, flowsRes, retinaRes] = await Promise.all([
      verifyMobileViewport(sharedBrowserA, MOBILE_VIEWPORTS[0], targetUrl, isLive, saveShotsDir, prefix),
      verifyMobileViewport(sharedBrowserB, MOBILE_VIEWPORTS[1], targetUrl, isLive, saveShotsDir, prefix),
      verifyDesktopTourRange(sharedBrowserA, targetUrl, isLive, saveShotsDir, prefix, 0, 16, true, true),
      verifyDesktopFlows(sharedBrowserB, targetUrl, isLive, saveShotsDir, prefix, mockRequests),
      verifyDesktopRetinaDpr(sharedBrowserA, targetUrl, isLive)
    ]);
    mobileResults = [m360, m390];
    desktopTour = mergeDesktopTourParts([tourPart]);
    desktopFlows = flowsRes;
    retinaResult = retinaRes;
  }

  const allFailures = [
    ...mobileResults.flatMap((res) => res.failures),
    ...desktopTour.failures,
    ...desktopFlows.failures,
    ...retinaResult.failures
  ];
  const summaryRows = mobileResults.flatMap((res) => res.rows);

  if (allFailures.length > 0) {
    console.error(`verify-mobile-ui FAILED (${allFailures.length} violations):`);
    for (const err of allFailures.slice(0, 40)) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  if (process.env.PRINT_SWEEP_TABLE === '1') {
    console.log(
      JSON.stringify(
        { desktopTour: desktopTour.meta, desktopFlows: desktopFlows.meta, retina: retinaResult.canvasRes, rows: summaryRows },
        null,
        2
      )
    );
  }
  const minGapHdr = summaryRows.length
    ? Math.min(...summaryRows.map((row) => (typeof row.gapHdr === 'number' ? row.gapHdr : 999)))
    : 0;
  const minGapSheet = summaryRows.length
    ? Math.min(...summaryRows.map((row) => (typeof row.gapSheet === 'number' ? row.gapSheet : 999)))
    : 0;
  const tour = desktopTour.meta;
  const flows = desktopFlows.meta;
  const parts = [];
  if (summaryRows.length > 0) {
    parts.push(`minGapHdr=${minGapHdr}px`, `minGapSheet=${minGapSheet}px`);
  }
  if (tour) {
    parts.push(
      `minCorridorGap=${tour.minCorridorGap}px`,
      `maxRackRight=${tour.maxRackRight}px`,
      `xrayDiffPct=${tour.xrayDiffPct}%`,
      `idleDraws=${tour.idleDraws}`,
      `activeSledZ=${tour.activeSledZ}`,
      `cameraTravel=${tour.totalCameraTravel}u`,
      `distinctWaypoints=${tour.distinctWaypoints}/16`
    );
  }
  if (retinaResult.canvasRes) {
    parts.push(`canvasRes=${retinaResult.canvasRes}`);
  }
  if (flows) {
    parts.push(
      `askWheelTop=${flows.askWheelScrollTop}px`,
      `cvWheelTop=${flows.cvWheelScrollTop}px`,
      `cvBottom=${flows.cvReachedBottom}`,
      `contactBottom=${flows.contactReachedBottom}`,
      `title="${flows.title}"`,
      `favicon=${flows.faviconStatus}`,
      `sessionKey="${flows.persistedSessionKey}"`
    );
  }
  console.log(`verify-mobile-ui${slice === 'all' ? '' : ` [${slice}]`}: PASS (${parts.join(', ')})`);
} finally {
  await Promise.all([
    sharedBrowserA?.close().catch(() => {}),
    sharedBrowserB?.close().catch(() => {})
  ]);
  if (staticHandle) {
    staticHandle.server.close();
  }
}
