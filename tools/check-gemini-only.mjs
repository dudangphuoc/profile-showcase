import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const BANNED_PACKAGES = [
  'openai',
  '@anthropic-ai/sdk',
  '@anthropic-ai/vertex-sdk',
  'anthropic',
  'ollama',
  'cohere-ai',
  '@mistralai/mistralai',
  'groq-sdk',
  'replicate',
  '@aws-sdk/client-bedrock-runtime',
  '@azure/openai',
  '@ai-sdk/openai',
  '@ai-sdk/anthropic',
  '@google/genai',
  '@google/generative-ai',
  'langchain'
];

const BANNED_IMPORT_REGEX =
  /(?:from\s+['"]|import\s*\(\s*['"]|require\s*\(\s*['"])(openai|@anthropic-ai\/[^'"]+|ollama|cohere-ai|@mistralai\/[^'"]+|groq-sdk|replicate|@aws-sdk\/client-bedrock[^'"]*|@azure\/openai|@ai-sdk\/openai|@ai-sdk\/anthropic|@google\/genai|@google\/generative-ai|langchain[^'"]*)['"]/g;

const HARDCODED_KEY_PATTERNS = [
  { name: 'google-api-key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { name: 'sk-secret-key', regex: /\bsk-[A-Za-z0-9_-]{20,}\b/g }
];

const packageJsonPaths = [
  path.join(rootDir, 'package.json'),
  path.join(rootDir, 'apps/web/package.json')
];

const violations = [];

for (const pkgPath of packageJsonPaths) {
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const allDeps = {
    ...(pkg.dependencies ?? {}),
    ...(pkg.devDependencies ?? {}),
    ...(pkg.optionalDependencies ?? {})
  };
  for (const depName of Object.keys(allDeps)) {
    if (
      BANNED_PACKAGES.includes(depName) ||
      depName.startsWith('@anthropic-ai/') ||
      depName.startsWith('@mistralai/')
    ) {
      violations.push(`${path.relative(rootDir, pkgPath)} -> banned direct AI SDK "${depName}"`);
    }
  }
}

const copilotClientPath = path.join(rootDir, 'apps/web/src/lib/copilotClient.ts');
const copilotClientSource = readFileSync(copilotClientPath, 'utf8');
if (!copilotClientSource.includes('/copilot.v1.ChatService/Stream')) {
  violations.push('apps/web/src/lib/copilotClient.ts -> missing /copilot.v1.ChatService/Stream route');
}
if (copilotClientSource.includes('unsupported-ai-provider')) {
  violations.push('apps/web/src/lib/copilotClient.ts -> unexpected client-side gemini- model block');
}

function collectSourceFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'build') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

const sourceFiles = collectSourceFiles(path.join(rootDir, 'apps'));
for (const filePath of sourceFiles) {
  const content = readFileSync(filePath, 'utf8');
  BANNED_IMPORT_REGEX.lastIndex = 0;
  let match = BANNED_IMPORT_REGEX.exec(content);
  while (match !== null) {
    const line = content.slice(0, match.index).split('\n').length;
    violations.push(`${path.relative(rootDir, filePath)}:${line} -> banned AI import "${match[1]}"`);
    match = BANNED_IMPORT_REGEX.exec(content);
  }
  for (const rule of HARDCODED_KEY_PATTERNS) {
    rule.regex.lastIndex = 0;
    const keyMatch = rule.regex.exec(content);
    if (keyMatch) {
      const line = content.slice(0, keyMatch.index).split('\n').length;
      violations.push(`${path.relative(rootDir, filePath)}:${line} -> hardcoded AI key (${rule.name})`);
    }
  }
}

if (violations.length > 0) {
  console.error('Direct-Copilot-Only AI gate FAILED:');
  for (const violation of violations) {
    console.error(`  - ${violation}`);
  }
  process.exit(1);
}

console.log(
  `check-copilot-only: PASS (${packageJsonPaths.length} manifests, ${sourceFiles.length} source files, direct /copilot.v1.ChatService/Stream verified)`
);
