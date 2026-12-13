import type { MarkdownBlockNode } from '../types/MarkdownBlockNode';
import type { MarkdownInlineToken } from '../types/MarkdownInlineToken';

const INLINE_PATTERN =
  /(\[([^\]\n]+)\]\(([^)\s]+)\)|`([^`\n]+)`|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*)/g;

function sanitizeLinkHref(rawHref: string): { href: string; external: boolean } | null {
  const cleaned = rawHref.replace(/[\u0000-\u001F\u007F\s]+/g, '').trim();
  if (!cleaned) {
    return null;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { href: parsed.href, external: true };
    }
    if (parsed.protocol === 'mailto:') {
      return { href: parsed.href, external: false };
    }
    return null;
  } catch {
    return null;
  }
}

export function parseInlineMarkdown(text: string): MarkdownInlineToken[] {
  const tokens: MarkdownInlineToken[] = [];
  let lastIndex = 0;
  INLINE_PATTERN.lastIndex = 0;

  let match = INLINE_PATTERN.exec(text);
  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }

    const fullMatch = match[0];
    if (match[2] !== undefined && match[3] !== undefined) {
      const safe = sanitizeLinkHref(match[3]);
      if (safe) {
        tokens.push({
          type: 'link',
          label: match[2],
          href: safe.href,
          external: safe.external
        });
      } else {
        tokens.push({ type: 'text', value: fullMatch });
      }
    } else if (match[4] !== undefined) {
      tokens.push({ type: 'code', value: match[4] });
    } else if (match[5] !== undefined) {
      tokens.push({ type: 'bold', value: match[5] });
    } else if (match[6] !== undefined) {
      tokens.push({ type: 'italic', value: match[6] });
    }

    lastIndex = match.index + fullMatch.length;
    match = INLINE_PATTERN.exec(text);
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ type: 'text', value: text }];
}

export function parseSafeMarkdown(markdown: string): MarkdownBlockNode[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlockNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    const fenceMatch = /^```([a-zA-Z0-9_+-]*)\s*$/.exec(trimmed);
    if (fenceMatch) {
      const language = fenceMatch[1] ?? '';
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !/^```\s*$/.test((lines[index] ?? '').trim())) {
        codeLines.push(lines[index] ?? '');
        index += 1;
      }
      if (index < lines.length && /^```\s*$/.test((lines[index] ?? '').trim())) {
        index += 1;
      }
      blocks.push({
        type: 'code-block',
        language,
        code: codeLines.join('\n')
      });
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch && headingMatch[1] && headingMatch[2]) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      blocks.push({
        type: 'heading',
        level,
        tokens: parseInlineMarkdown(headingMatch[2].trim())
      });
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: MarkdownInlineToken[][] = [];
      while (index < lines.length) {
        const current = (lines[index] ?? '').trim();
        const itemMatch = /^[-*]\s+(.+)$/.exec(current);
        if (!itemMatch || !itemMatch[1]) {
          break;
        }
        items.push(parseInlineMarkdown(itemMatch[1].trim()));
        index += 1;
      }
      blocks.push({ type: 'unordered-list', items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: MarkdownInlineToken[][] = [];
      while (index < lines.length) {
        const current = (lines[index] ?? '').trim();
        const itemMatch = /^\d+\.\s+(.+)$/.exec(current);
        if (!itemMatch || !itemMatch[1]) {
          break;
        }
        items.push(parseInlineMarkdown(itemMatch[1].trim()));
        index += 1;
      }
      blocks.push({ type: 'ordered-list', items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const current = (lines[index] ?? '').trim();
      if (
        !current ||
        /^```/.test(current) ||
        /^#{1,4}\s+/.test(current) ||
        /^[-*]\s+/.test(current) ||
        /^\d+\.\s+/.test(current)
      ) {
        break;
      }
      paragraphLines.push(current);
      index += 1;
    }
    if (paragraphLines.length > 0) {
      blocks.push({
        type: 'paragraph',
        tokens: parseInlineMarkdown(paragraphLines.join(' '))
      });
    }
  }

  return blocks;
}
