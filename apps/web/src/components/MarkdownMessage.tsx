import { Fragment } from 'react';
import { parseSafeMarkdown } from '../lib/parseSafeMarkdown';
import type { MarkdownInlineToken } from '../types/MarkdownInlineToken';
import type { MarkdownMessageProps } from '../types/MarkdownMessageProps';

function renderInlineTokens(tokens: MarkdownInlineToken[], keyPrefix: string) {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-[#F3F4F6]">
            {token.value}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic text-[#E5E7EB]">
            {token.value}
          </em>
        );
      case 'code':
        return (
          <code
            key={key}
            className="rounded border border-white/10 bg-[#0A0B0E] px-1.5 py-0.5 font-mono-tech text-[0.82em] text-[#F3F4F6]"
          >
            {token.value}
          </code>
        );
      case 'link':
        return (
          <a
            key={key}
            href={token.href}
            target={token.external ? '_blank' : undefined}
            rel={token.external ? 'noopener noreferrer' : undefined}
            className="underline decoration-[#D97706]/80 underline-offset-2 text-[#F3F4F6] hover:text-[#FBBF24]"
          >
            {token.label}
          </a>
        );
      default:
        return <Fragment key={key}>{token.value}</Fragment>;
    }
  });
}

export function MarkdownMessage({ content }: MarkdownMessageProps) {
  const blocks = parseSafeMarkdown(content);

  return (
    <div className="space-y-2 text-sm leading-relaxed text-[#D1D5DB]">
      {blocks.map((block, index) => {
        const key = `b-${index}`;
        switch (block.type) {
          case 'heading':
            if (block.level === 4) {
              return (
                <h4 key={key} className="pt-1 text-xs font-semibold tracking-wide text-[#F3F4F6] uppercase">
                  {renderInlineTokens(block.tokens, key)}
                </h4>
              );
            }
            return (
              <h3 key={key} className="pt-1 font-display text-sm font-semibold text-[#F3F4F6]">
                {renderInlineTokens(block.tokens, key)}
              </h3>
            );
          case 'unordered-list':
            return (
              <ul key={key} className="list-disc space-y-1 pl-5 text-[#D1D5DB]">
                {block.items.map((itemTokens, itemIdx) => (
                  <li key={`${key}-li-${itemIdx}`}>
                    {renderInlineTokens(itemTokens, `${key}-li-${itemIdx}`)}
                  </li>
                ))}
              </ul>
            );
          case 'ordered-list':
            return (
              <ol key={key} className="list-decimal space-y-1 pl-5 text-[#D1D5DB]">
                {block.items.map((itemTokens, itemIdx) => (
                  <li key={`${key}-li-${itemIdx}`}>
                    {renderInlineTokens(itemTokens, `${key}-li-${itemIdx}`)}
                  </li>
                ))}
              </ol>
            );
          case 'code-block':
            return (
              <pre
                key={key}
                className="overflow-x-auto rounded-md border border-white/10 bg-[#0A0B0E] p-3 font-mono-tech text-xs leading-relaxed text-[#E5E7EB]"
              >
                <code>{block.code}</code>
              </pre>
            );
          default:
            return (
              <p key={key} className="text-pretty">
                {renderInlineTokens(block.tokens, key)}
              </p>
            );
        }
      })}
    </div>
  );
}
