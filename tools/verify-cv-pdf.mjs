import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inflateSync } from 'node:zlib';
import { PDFDocument } from 'pdf-lib';
import ts from 'typescript';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const coreSourcePath = path.join(rootDir, 'apps/web/src/lib/cvPdfCore.ts');
const distDir = path.join(rootDir, 'apps/web/dist');
const tempModulePath = path.join(distDir, '.verify-cv-core.mjs');

const EXPECTED_TITLE = 'Vu Vo Hoang — Senior Software Engineer';

const LEAK_PATTERNS = [
  { name: 'vn-phone', regex: /(?:\+84|0)(?:[\s.-]?)(?:3|5|7|8|9)(?:[\s.-]?\d){8}\b/ },
  { name: 'district-address', regex: /\b(?:District|Quận|Quan)\s+\d{1,2}\b/i },
  { name: 'salary-figure', regex: /\b\d{2,3}\s*(?:million|trieu|triệu)\s*(?:vnd|vnđ|đ)\b/i },
  { name: 'usd-salary', regex: /\$\s?\d{2,3}[,.]\d{3}\b/ },
  { name: 'private-key', regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ }
];

const DIRTY_PDF_PATTERNS = [
  { name: 'file-url', regex: /file:\/\//i },
  { name: 'html-extension', regex: /\.html\b/i },
  { name: 'dirty-cv-title', regex: /CV_Vu_Vo_Hoang/i },
  { name: 'browser-print-timestamp', regex: /\b\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}\s*[AP]M\b/i }
];

const LONG_AI_GO_NODE_JD = [
  'We are hiring a Staff / Principal Distributed Systems & AI Platform Engineer to architect multi-region microservices across Golang (Gin, Fiber, Echo, gRPC, Protobuf), Node.js (NestJS, Express, TypeScript, Next.js), Python, and .NET Core.',
  'Responsibilities include building low-latency Hybrid RAG pipelines backed by Qdrant vector search, Memgraph knowledge graphs, PostgreSQL, Redis, ClickHouse, Kafka, and RabbitMQ on AWS and Kubernetes with full OpenTelemetry observability.',
  'You will lead multi-tenant SaaS database isolation, CI/CD release governance, automated tax/compliance ledger processing, and real-time IoT telemetry ingestion at tens of thousands of events per second.',
  'Additional scope includes designing resumable database migration frameworks, deterministic outbox messaging, strict zero-trust JWT tenant scoping, human-in-the-loop agentic workflows, and cost-aware LLM routing across production clusters.'
]
  .join(' ')
  .repeat(3)
  .slice(0, 2500);

const TEST_CASES = [
  {
    id: 'short-generic',
    targetRole: 'Senior Backend Engineer',
    jobDescription: 'Seeking a Senior Backend Engineer experienced with distributed systems, relational databases, and cloud reliability.',
    summaryOverride: undefined
  },
  {
    id: 'dotnet-aws-multitenant',
    targetRole: 'Staff .NET Cloud Architect',
    jobDescription: 'Hiring a Staff .NET / C# Architect to lead multi-tenant SaaS on AWS, Kubernetes, PostgreSQL, SQL Server, RabbitMQ, and OpenTelemetry.',
    summaryOverride:
      '## Tailored Summary\n- **Senior Software Engineer** with .NET/C# and Golang building *.NET* multi-tenant platforms on `AWS` and Kubernetes.\n- Delivered 2,000+ merchant POS infrastructure with 80%+ faster onboarding and resilient cloud operations.'
  },
  {
    id: 'long-go-node-ai-rag',
    targetRole: 'Staff Distributed Systems & AI Engineer',
    jobDescription: LONG_AI_GO_NODE_JD,
    summaryOverride:
      '**Staff-level Engineer** with 8+ years across .NET / C#, Node.js, Golang, Python, and AI-driven distributed systems. Architected a 2,000+ merchant multi-tenant ecosystem with MAF multi-agent workflows, Hybrid RAG (Qdrant + Memgraph), and 100K-device real-time IoT ingestion on AWS and Kubernetes.'
  }
];

function loadFontBuffers() {
  const fontsDir = path.join(rootDir, 'apps/web/public/fonts');
  return {
    regular: new Uint8Array(readFileSync(path.join(fontsDir, 'Lato-regular.ttf'))),
    bold: new Uint8Array(readFileSync(path.join(fontsDir, 'Lato-bold.ttf'))),
    italic: new Uint8Array(readFileSync(path.join(fontsDir, 'Lato-italic.ttf'))),
    boldItalic: new Uint8Array(readFileSync(path.join(fontsDir, 'Lato-boldItalic.ttf')))
  };
}

function extractPdfInspectableText(pdfBytes) {
  const buf = Buffer.from(pdfBytes);
  const parts = [buf.toString('latin1')];
  const streamMarker = Buffer.from('stream');
  const endMarker = Buffer.from('endstream');
  let offset = 0;

  while (offset < buf.length) {
    const startIdx = buf.indexOf(streamMarker, offset);
    if (startIdx === -1) {
      break;
    }
    let dataStart = startIdx + streamMarker.length;
    if (buf[dataStart] === 0x0d && buf[dataStart + 1] === 0x0a) {
      dataStart += 2;
    } else if (buf[dataStart] === 0x0a) {
      dataStart += 1;
    }
    const endIdx = buf.indexOf(endMarker, dataStart);
    if (endIdx === -1) {
      break;
    }
    const slice = buf.subarray(dataStart, endIdx);
    try {
      const inflated = inflateSync(slice);
      parts.push(inflated.toString('latin1'));
    } catch {
      parts.push(slice.toString('latin1'));
    }
    offset = endIdx + endMarker.length;
  }

  return parts.join('\n');
}

mkdirSync(distDir, { recursive: true });
const source = readFileSync(coreSourcePath, 'utf8');
const transpiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
    moduleResolution: ts.ModuleResolutionKind.Bundler
  },
  fileName: coreSourcePath
});
writeFileSync(tempModulePath, transpiled.outputText, 'utf8');

try {
  const { composeTailoredCvDocument, renderTailoredCvPdfBytes } = await import(
    pathToFileURL(tempModulePath).href
  );
  const profile = JSON.parse(readFileSync(path.join(rootDir, 'content/profile.json'), 'utf8'));
  const fonts = loadFontBuffers();
  const saveDir = (process.env.SAVE_VERIFY_PDF_DIR ?? '').trim();
  if (saveDir) {
    mkdirSync(saveDir, { recursive: true });
  }

  for (const tc of TEST_CASES) {
    const doc = composeTailoredCvDocument(
      profile,
      tc.jobDescription,
      tc.targetRole,
      tc.summaryOverride
    );

    if (doc.summary.includes('**') || doc.summary.includes('##') || doc.summary.includes('`')) {
      throw new Error(`[${tc.id}] Markdown tokens remained in summary: ${doc.summary}`);
    }
    if (tc.summaryOverride?.includes('C#') && (!doc.summary.includes('C#') || /\.NET\/C(?:[,\s]|$)/.test(doc.summary))) {
      throw new Error(`[${tc.id}] C# hash character was stripped in summary: ${doc.summary}`);
    }

    const serializedDoc = JSON.stringify(doc);
    for (const rule of LEAK_PATTERNS) {
      if (rule.regex.test(serializedDoc)) {
        throw new Error(`[${tc.id}] Privacy/vault leak matched rule ${rule.name}`);
      }
    }

    const pdfBytes = await renderTailoredCvPdfBytes(doc, fonts);
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString('ascii');
    if (header !== '%PDF-') {
      throw new Error(`[${tc.id}] Invalid PDF header: ${header}`);
    }
    if (pdfBytes.byteLength < 10000) {
      throw new Error(`[${tc.id}] Unexpectedly small PDF (${pdfBytes.byteLength} bytes)`);
    }

    const loaded = await PDFDocument.load(pdfBytes, { updateMetadata: false });
    if (loaded.getPageCount() !== 2) {
      throw new Error(`[${tc.id}] Expected 2 pages, got ${loaded.getPageCount()}`);
    }

    const title = loaded.getTitle() ?? '';
    const author = loaded.getAuthor() ?? '';
    const creator = loaded.getCreator() ?? '';
    const producer = loaded.getProducer() ?? '';
    const subject = loaded.getSubject() ?? '';

    if (title !== EXPECTED_TITLE) {
      throw new Error(`[${tc.id}] Expected PDF title "${EXPECTED_TITLE}", got "${title}"`);
    }
    if (author !== 'Vu Vo Hoang') {
      throw new Error(`[${tc.id}] Expected PDF author "Vu Vo Hoang", got "${author}"`);
    }
    if (creator !== 'profile.hexbox.vn' || producer !== 'profile.hexbox.vn') {
      throw new Error(`[${tc.id}] Unexpected PDF creator/producer: "${creator}" / "${producer}"`);
    }

    const metaCorpus = [title, author, creator, producer, subject].join('\n');
    const rawCorpus = extractPdfInspectableText(pdfBytes);
    const combinedCorpus = `${metaCorpus}\n${rawCorpus}`;

    for (const rule of DIRTY_PDF_PATTERNS) {
      if (rule.regex.test(combinedCorpus)) {
        throw new Error(`[${tc.id}] Dirty browser-print/title artifact matched ${rule.name}`);
      }
    }

    if (saveDir) {
      writeFileSync(path.join(saveDir, `cv-${tc.id}.pdf`), pdfBytes);
    }

    console.log(
      `  ✓ ${tc.id}: ${loaded.getPageCount()} pages, ${(pdfBytes.byteLength / 1024).toFixed(1)} KiB, title="${title}", skills=${doc.skills.length}, matched=[${doc.matchedKeywords.join(', ')}]`
    );
  }

  console.log(
    `verify-cv-pdf: PASS (3/3 JD cases produced clean 2-page A4 PDFs, title="${EXPECTED_TITLE}", 0 dirty artifacts, 0 leaks)`
  );
} finally {
  rmSync(tempModulePath, { force: true });
}
