import type { MarkdownInlineToken } from './MarkdownInlineToken';

export type MarkdownBlockNode =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; tokens: MarkdownInlineToken[] }
  | { type: 'paragraph'; tokens: MarkdownInlineToken[] }
  | { type: 'unordered-list'; items: MarkdownInlineToken[][] }
  | { type: 'ordered-list'; items: MarkdownInlineToken[][] }
  | { type: 'code-block'; language: string; code: string };
