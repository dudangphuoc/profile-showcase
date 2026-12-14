import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const IGNORED_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', '.playwright-mcp', 'tmp']);
const BINARY_EXTENSIONS = new Set([
  '.ttf',
  '.otf',
  '.woff',
  '.woff2',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.pdf',
  '.ico',
  '.zip'
]);

const GENERIC_PATTERNS = [
  { name: 'vn-phone-number', regex: /(?:\+84|0)(?:[\s.-]?)(?:3|5|7|8|9)(?:[\s.-]?\d){8}\b/g },
  { name: 'district-address', regex: /\b(?:District|Quận|Quan)\s+\d{1,2}\b/gi },
  { name: 'vnd-salary-figure', regex: /\b\d{2,3}\s*(?:million|trieu|triệu)\s*(?:vnd|vnđ|đ)\b/gi },
  { name: 'vnd-formatted-salary', regex: /\b\d{2,3}[,.]\d{3}[,.]\d{3}\b/g },
  { name: 'usd-salary-figure', regex: /\$\s?\d{2,3}[,.]\d{3}\b/g },
  { name: 'private-key-block', regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g },
  { name: 'github-pat', regex: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g },
  { name: 'google-api-key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { name: 'generic-secret-token', regex: /\bsk-[A-Za-z0-9]{20,}\b/g },
  { name: 'slack-token', regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g }
];

const FORBIDDEN_ARCH_TERMS = [
  'quantum',
  'dilution',
  'chandelier',
  'cryo',
  'qubit',
  'superconducting',
  'factory tour'
];

const FORBIDDEN_PUBLIC_UI_STRINGS = [
  'Tailor CV',
  'tailor cv',
  'tailored cv',
  'jd-tailored',
  'A0005',
  'Base CV',
  'Download Base CV',
  'Interactive Recruiter Portal',
  'Ask Gemini Assistant',
  'Local key unset',
  'Local SMTP unset',
  'Load Sample JD',
  'Zero split blocks',
  'Gemini-only',
  'Open to selective',
  'selective Senior',
  'Available selectively',
  'engineering mandates',
  'Vu Vo Hoàng',
  'Võ Hoàng Vũ',
  'Edge Mesh Chassis',
  'copper busbars',
  'copper toroids',
  'Stream Ingestion Rotor',
  'Feature Cartridges',
  'vault cartridges',
  'silicon die',
  'heat-pipes',
  'louvers',
  'vernier',
  'Canopy',
  '#d97706'
];

const FORBIDDEN_PUBLIC_REGEXES = [
  { name: 'legacy-tier-code', regex: /\bT[1-7][AB]?\b/g }
];

function collectTextFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTextFiles(fullPath));
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (!BINARY_EXTENSIONS.has(ext) && entry.name !== 'package-lock.json') {
        results.push(fullPath);
      }
    }
  }
  return results;
}

function loadOptionalDenylist() {
  const denylistPath = (process.env.PRIVACY_DENYLIST_FILE ?? '').trim();
  if (!denylistPath || !existsSync(denylistPath)) {
    return [];
  }
  return readFileSync(denylistPath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));
}

const files = collectTextFiles(rootDir);
const denylist = loadOptionalDenylist();
const findings = [];

for (const filePath of files) {
  const relativePath = path.relative(rootDir, filePath).replace(/\\/g, '/');
  if (relativePath === 'tools/check-privacy-leaks.mjs') {
    continue;
  }
  const lowerPath = relativePath.toLowerCase();
  for (const term of FORBIDDEN_ARCH_TERMS) {
    if (lowerPath.includes(term)) {
      findings.push(`${relativePath}:0 [forbidden-arch-filename:${term}]`);
    }
  }
  const content = readFileSync(filePath, 'utf8');
  const lowerAllContent = content.toLowerCase();
  for (const term of FORBIDDEN_ARCH_TERMS) {
    const idx = lowerAllContent.indexOf(term);
    if (idx !== -1) {
      const line = content.slice(0, idx).split('\n').length;
      findings.push(`${relativePath}:${line} [forbidden-arch-term:${term}]`);
    }
  }

  for (const rule of GENERIC_PATTERNS) {
    rule.regex.lastIndex = 0;
    const match = rule.regex.exec(content);
    if (match) {
      const line = content.slice(0, match.index).split('\n').length;
      findings.push(`${relativePath}:${line} [${rule.name}]`);
    }
  }

  const isPublicCopyScope =
    relativePath.startsWith('content/') ||
    relativePath.startsWith('apps/web/') ||
    relativePath === 'README.md' ||
    relativePath === 'DESIGN.md';

  if (isPublicCopyScope) {
    const lowerContent = content.toLowerCase();
    for (const phrase of FORBIDDEN_PUBLIC_UI_STRINGS) {
      const idx = lowerContent.indexOf(phrase.toLowerCase());
      if (idx !== -1) {
        const line = content.slice(0, idx).split('\n').length;
        findings.push(`${relativePath}:${line} [forbidden-ui-string:${phrase}]`);
      }
    }
    for (const rule of FORBIDDEN_PUBLIC_REGEXES) {
      rule.regex.lastIndex = 0;
      const match = rule.regex.exec(content);
      if (match) {
        const line = content.slice(0, match.index).split('\n').length;
        findings.push(`${relativePath}:${line} [${rule.name}:${match[0]}]`);
      }
    }
  }

  if (denylist.length > 0) {
    const lowerContent = content.toLowerCase();
    for (const term of denylist) {
      const idx = lowerContent.indexOf(term.toLowerCase());
      if (idx !== -1) {
        const line = content.slice(0, idx).split('\n').length;
        findings.push(`${relativePath}:${line} [external-denylist-match]`);
      }
    }
  }
}

if (findings.length > 0) {
  console.error('Privacy leak gate FAILED:');
  for (const finding of findings) {
    console.error(`  - ${finding}`);
  }
  process.exit(1);
}

console.log(
  `check-privacy-leaks: PASS (${files.length} files scanned, ${denylist.length} external denylist rules, 0 leaks)`
);
