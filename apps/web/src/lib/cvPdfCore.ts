import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb } from 'pdf-lib';
import type { PDFFont, PDFPage } from 'pdf-lib';
import type { CvEmbeddedFonts } from '../types/CvEmbeddedFonts';
import type { CvFontBuffers } from '../types/CvFontBuffers';
import type { CvLayoutMetrics } from '../types/CvLayoutMetrics';
import type { PublicProfileData } from '../types/PublicProfileData';
import type { TailoredCvDocument } from '../types/TailoredCvDocument';
import type { TailoredCvProjectEntry } from '../types/TailoredCvProjectEntry';
import type { TailoredCvSkillRow } from '../types/TailoredCvSkillRow';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_TOP = 28.35;
const MARGIN_BOTTOM = 28.35;
const MARGIN_LEFT = 35.4;
const MARGIN_RIGHT = 28.75;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
const AVAILABLE_HEIGHT = A4_HEIGHT - MARGIN_TOP - MARGIN_BOTTOM;

const COLOR_BLACK = rgb(0, 0, 0);
const COLOR_BODY = rgb(0.11, 0.11, 0.11);
const COLOR_SUBHEADER = rgb(0.2, 0.2, 0.2);
const COLOR_SEPARATOR = rgb(0.35, 0.35, 0.35);
const COLOR_TECH = rgb(0.33, 0.33, 0.33);
const COLOR_DIVIDER = rgb(0.2, 0.2, 0.2);

const KEYWORD_MATCHERS: Array<{ label: string; pattern: RegExp }> = [
  { label: '.NET', pattern: /(?:^|[^a-z0-9])(?:\.net|c#|asp\.net|ef core|dotnet)(?:$|[^a-z0-9])/i },
  { label: 'Golang', pattern: /\b(?:golang|go|gin|fiber|echo|grpc|protobuf)\b/i },
  { label: 'Node.js', pattern: /\b(?:node|nodejs|nestjs|express|typescript)\b|node\.js|next\.js/i },
  { label: 'Python', pattern: /\b(?:python|fastapi|django|pytorch)\b/i },
  { label: 'AI / RAG', pattern: /\b(?:ai|llm|rag|agent|maf|mcp|qdrant|memgraph)\b/i },
  { label: 'Cloud & K8s', pattern: /\b(?:kubernetes|k8s|aws|docker|cloud|opentelemetry)\b/i },
  { label: 'IoT & Streaming', pattern: /\b(?:iot|telemetry|jt808|gps|kafka|rabbitmq|real-time)\b/i },
  { label: 'Multi-Tenant', pattern: /\b(?:multi-tenant|tenant|rls|postgresql|pos|saas)\b/i }
];

const CONDENSATION_PASSES: CvLayoutMetrics[] = [
  {
    bodySize: 9.5,
    bodyLineHeight: 12.6,
    headingSize: 10,
    sectionGapBefore: 12,
    sectionGapAfter: 4.5,
    entryGap: 7.5,
    bulletGap: 2.2,
    skillGap: 2.2,
    techSize: 9,
    techLineHeight: 11.6
  },
  {
    bodySize: 9.2,
    bodyLineHeight: 12.1,
    headingSize: 9.7,
    sectionGapBefore: 10.5,
    sectionGapAfter: 4,
    entryGap: 6.5,
    bulletGap: 1.9,
    skillGap: 1.9,
    techSize: 8.7,
    techLineHeight: 11.1
  },
  {
    bodySize: 8.95,
    bodyLineHeight: 11.6,
    headingSize: 9.4,
    sectionGapBefore: 9,
    sectionGapAfter: 3.5,
    entryGap: 5.5,
    bulletGap: 1.5,
    skillGap: 1.6,
    techSize: 8.45,
    techLineHeight: 10.6
  },
  {
    bodySize: 8.7,
    bodyLineHeight: 11.1,
    headingSize: 9.2,
    sectionGapBefore: 7.5,
    sectionGapAfter: 3,
    entryGap: 4.8,
    bulletGap: 1.2,
    skillGap: 1.3,
    techSize: 8.2,
    techLineHeight: 10.2
  },
  {
    bodySize: 8.35,
    bodyLineHeight: 10.5,
    headingSize: 8.9,
    sectionGapBefore: 6.5,
    sectionGapAfter: 2.5,
    entryGap: 4,
    bulletGap: 1,
    skillGap: 1,
    techSize: 7.9,
    techLineHeight: 9.7
  }
];

function sanitizePdfText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
}

export function stripMarkdownFormatting(raw: string): string {
  const cleanedLines = raw
    .replace(/\r\n/g, '\n')
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[a-zA-Z0-9_-]*\n?/g, '').replace(/```/g, ''))
    .split('\n')
    .filter((line) => !/^\s{0,3}#{1,6}\s+/.test(line))
    .map((line) =>
      line
        .replace(/^\s*[-*+]\s+/, '')
        .replace(/^\s*\d+\.\s+/, '')
        .replace(/^\s*>\s?/, '')
        .trim()
    )
    .filter((line) => line.length > 0);

  return sanitizePdfText(
    cleanedLines
      .join(' ')
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/(^|\s)#+(?=\s|$)/g, '$1')
      .replace(/[*`]/g, '')
      .replace(/\s+/g, ' ')
  );
}

function clampSummaryLength(summary: string, maxChars = 620): string {
  if (summary.length <= maxChars) {
    return summary;
  }
  const sliced = summary.slice(0, maxChars);
  const lastPeriod = sliced.lastIndexOf('.');
  if (lastPeriod >= 220) {
    return sliced.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(' ');
  return `${sliced.slice(0, lastSpace > 180 ? lastSpace : maxChars).trim()}.`;
}

export function extractMatchedKeywords(jobDescription: string, targetRole: string): string[] {
  const haystack = `${targetRole} ${jobDescription}`;
  const matched: string[] = [];
  for (const matcher of KEYWORD_MATCHERS) {
    if (matcher.pattern.test(haystack)) {
      matched.push(matcher.label);
    }
  }
  return matched;
}

function tokenizeQuery(jobDescription: string, targetRole: string): string[] {
  const combined = `${targetRole} ${jobDescription}`.toLowerCase();
  const rawTokens = combined.match(/[a-z0-9.+#-]{2,}/g) ?? [];
  return Array.from(new Set(rawTokens));
}

function scoreTextRelevance(text: string, queryTokens: string[], matchedKeywords: string[]): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const kw of matchedKeywords) {
    const matcher = KEYWORD_MATCHERS.find((item) => item.label === kw);
    if (matcher && matcher.pattern.test(text)) {
      score += 4;
    }
  }
  for (const token of queryTokens) {
    if (token.length >= 3 && lower.includes(token)) {
      score += 1;
    }
  }
  return score;
}

function selectPrioritizedSkills(
  profile: PublicProfileData,
  queryTokens: string[],
  matchedKeywords: string[]
): TailoredCvSkillRow[] {
  const candidates = profile.skills
    .map((group, originalIndex) => {
      const blob = `${group.category} ${group.items.join(' ')}`;
      const explicitlyMatched =
        matchedKeywords.some((kw) => {
          const matcher = KEYWORD_MATCHERS.find((item) => item.label === kw);
          return Boolean(matcher && matcher.pattern.test(blob));
        }) ||
        group.items.some((item) => queryTokens.includes(item.toLowerCase()));
      const relevance = scoreTextRelevance(blob, queryTokens, matchedKeywords);
      return {
        group,
        originalIndex,
        included: group.coreResumeGroup || explicitlyMatched,
        relevance
      };
    })
    .filter((entry) => entry.included);

  candidates.sort((a, b) => {
    if (b.relevance !== a.relevance) {
      return b.relevance - a.relevance;
    }
    return a.originalIndex - b.originalIndex;
  });

  return candidates.map((entry) => ({
    category: sanitizePdfText(entry.group.category),
    itemsText: sanitizePdfText(entry.group.items.join(', '))
  }));
}

function selectPrioritizedProjects(
  profile: PublicProfileData,
  queryTokens: string[],
  matchedKeywords: string[]
): TailoredCvProjectEntry[] {
  const scored = profile.keyProjects.map((project, originalIndex) => {
    const blob = `${project.name} ${project.subtitle} ${project.bullets.join(' ')} ${project.tech}`;
    return {
      project,
      originalIndex,
      relevance: scoreTextRelevance(blob, queryTokens, matchedKeywords)
    };
  });

  scored.sort((a, b) => {
    if (b.relevance !== a.relevance) {
      return b.relevance - a.relevance;
    }
    return a.originalIndex - b.originalIndex;
  });

  return scored.map(({ project }) => ({
    name: sanitizePdfText(project.name),
    subtitle: sanitizePdfText(project.subtitle),
    bullets: project.bullets.map((bullet) => sanitizePdfText(bullet)),
    tech: sanitizePdfText(project.tech)
  }));
}

export function composeTailoredCvDocument(
  profile: PublicProfileData,
  jobDescription: string,
  targetRole: string,
  tailoredSummaryOverride?: string
): TailoredCvDocument {
  const matchedKeywords = extractMatchedKeywords(jobDescription, targetRole);
  const queryTokens = tokenizeQuery(jobDescription, targetRole);
  const cleanedOverride = tailoredSummaryOverride
    ? clampSummaryLength(stripMarkdownFormatting(tailoredSummaryOverride))
    : '';
  const summary =
    cleanedOverride.length >= 40 ? cleanedOverride : sanitizePdfText(profile.summary);

  const trimmedRole = sanitizePdfText(targetRole);
  const baseHeadline = sanitizePdfText(profile.cvHeadline);
  const headline = trimmedRole
    ? baseHeadline.toLowerCase().includes(trimmedRole.toLowerCase())
      ? baseHeadline
      : `${trimmedRole}  |  .NET  |  Fullstack & AI-driven Systems`
    : baseHeadline;

  const contactParts = [
    sanitizePdfText(profile.location),
    ...profile.publicEmails.map((email) => sanitizePdfText(email)),
    sanitizePdfText(profile.website)
  ].filter(Boolean);

  return {
    headerName: sanitizePdfText(profile.cvHeaderName),
    headline,
    contactLine: contactParts.join('  |  '),
    summary,
    skills: selectPrioritizedSkills(profile, queryTokens, matchedKeywords),
    experience: profile.workExperience.map((entry) => ({
      company: sanitizePdfText(entry.company),
      role: sanitizePdfText(entry.role),
      period: sanitizePdfText(entry.period),
      bullets: entry.bullets.map((bullet) => sanitizePdfText(bullet)),
      tech: sanitizePdfText(entry.tech)
    })),
    projects: selectPrioritizedProjects(profile, queryTokens, matchedKeywords),
    educationInstitution: sanitizePdfText(profile.education.institution),
    educationCity: sanitizePdfText(profile.education.city),
    educationCredentials: sanitizePdfText(profile.education.credentials),
    languages: profile.languages.map((item) => ({
      language: sanitizePdfText(item.language),
      proficiency: sanitizePdfText(item.proficiency)
    })),
    matchedKeywords
  };
}

function splitOversizedToken(
  token: string,
  font: PDFFont,
  size: number,
  maxWidth: number
): string[] {
  const parts: string[] = [];
  let current = '';
  for (const ch of token) {
    const candidate = current + ch;
    if (current && font.widthOfTextAtSize(candidate, size) > maxWidth) {
      parts.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }
  if (current) {
    parts.push(current);
  }
  return parts;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [''];
  }
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = '';
    }

    if (font.widthOfTextAtSize(word, size) <= maxWidth) {
      current = word;
    } else {
      const broken = splitOversizedToken(word, font, size, maxWidth);
      for (const piece of broken.slice(0, -1)) {
        lines.push(piece);
      }
      current = broken[broken.length - 1] ?? '';
    }
  }

  if (current) {
    lines.push(current);
  }
  return lines;
}

function wrapWithFirstLineOffset(
  text: string,
  font: PDFFont,
  size: number,
  firstLineMaxWidth: number,
  subsequentMaxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [''];
  }

  const lines: string[] = [];
  let current = '';
  let isFirstLine = true;

  for (const word of words) {
    const limit = isFirstLine ? firstLineMaxWidth : subsequentMaxWidth;
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= limit) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = '';
      isFirstLine = false;
    } else if (isFirstLine) {
      lines.push('');
      isFirstLine = false;
    }

    const activeLimit = isFirstLine ? firstLineMaxWidth : subsequentMaxWidth;
    if (font.widthOfTextAtSize(word, size) <= activeLimit) {
      current = word;
    } else {
      const broken = splitOversizedToken(word, font, size, activeLimit);
      for (const piece of broken.slice(0, -1)) {
        lines.push(piece);
      }
      current = broken[broken.length - 1] ?? '';
    }
  }

  if (current || lines.length === 0) {
    lines.push(current);
  }
  return lines;
}

function fitFontSizeToWidth(
  text: string,
  font: PDFFont,
  preferredSize: number,
  minSize: number,
  maxWidth: number
): number {
  let size = preferredSize;
  while (size > minSize && font.widthOfTextAtSize(text, size) > maxWidth) {
    size -= 0.25;
  }
  return size;
}

function renderPage1(
  page: PDFPage | null,
  doc: TailoredCvDocument,
  fonts: CvEmbeddedFonts,
  metrics: CvLayoutMetrics
): number {
  let cursorY = A4_HEIGHT - MARGIN_TOP;

  const headerNameSize = 19;
  cursorY -= headerNameSize;
  if (page) {
    page.drawText(doc.headerName, {
      x: MARGIN_LEFT,
      y: cursorY,
      size: headerNameSize,
      font: fonts.bold,
      color: COLOR_BLACK
    });
  }

  const headlineSize = 10.5;
  const headlineLines = wrapText(doc.headline, fonts.regular, headlineSize, CONTENT_WIDTH);
  cursorY -= 4;
  for (const line of headlineLines) {
    cursorY -= headlineSize + 2;
    if (page) {
      page.drawText(line, {
        x: MARGIN_LEFT,
        y: cursorY,
        size: headlineSize,
        font: fonts.regular,
        color: COLOR_SUBHEADER
      });
    }
  }

  const contactSize = fitFontSizeToWidth(doc.contactLine, fonts.regular, 9.8, 8.2, CONTENT_WIDTH);
  cursorY -= contactSize + 3.5;
  if (page) {
    page.drawText(doc.contactLine, {
      x: MARGIN_LEFT,
      y: cursorY,
      size: contactSize,
      font: fonts.regular,
      color: COLOR_SUBHEADER
    });
  }

  cursorY -= 6;
  if (page) {
    page.drawLine({
      start: { x: MARGIN_LEFT, y: cursorY },
      end: { x: A4_WIDTH - MARGIN_RIGHT, y: cursorY },
      thickness: 0.75,
      color: COLOR_DIVIDER
    });
  }

  cursorY -= metrics.sectionGapBefore;
  cursorY -= metrics.headingSize;
  if (page) {
    page.drawText('SUMMARY', {
      x: MARGIN_LEFT,
      y: cursorY,
      size: metrics.headingSize,
      font: fonts.bold,
      color: COLOR_BLACK
    });
  }
  cursorY -= metrics.sectionGapAfter;

  const summaryLines = wrapText(doc.summary, fonts.regular, metrics.bodySize, CONTENT_WIDTH);
  for (const line of summaryLines) {
    cursorY -= metrics.bodyLineHeight;
    if (page) {
      page.drawText(line, {
        x: MARGIN_LEFT,
        y: cursorY,
        size: metrics.bodySize,
        font: fonts.regular,
        color: COLOR_BODY
      });
    }
  }

  cursorY -= metrics.sectionGapBefore;
  cursorY -= metrics.headingSize;
  if (page) {
    page.drawText('TECHNICAL SKILLS', {
      x: MARGIN_LEFT,
      y: cursorY,
      size: metrics.headingSize,
      font: fonts.bold,
      color: COLOR_BLACK
    });
  }
  cursorY -= metrics.sectionGapAfter;

  for (let i = 0; i < doc.skills.length; i += 1) {
    const skill = doc.skills[i];
    if (!skill) {
      continue;
    }
    const labelText = `${skill.category}: `;
    const labelWidth = fonts.bold.widthOfTextAtSize(labelText, metrics.bodySize);
    const firstLineLimit = Math.max(80, CONTENT_WIDTH - labelWidth);
    const wrappedItems = wrapWithFirstLineOffset(
      skill.itemsText,
      fonts.regular,
      metrics.bodySize,
      firstLineLimit,
      CONTENT_WIDTH
    );

    for (let lineIndex = 0; lineIndex < wrappedItems.length; lineIndex += 1) {
      const lineText = wrappedItems[lineIndex] ?? '';
      cursorY -= metrics.bodyLineHeight;
      if (page) {
        if (lineIndex === 0) {
          page.drawText(labelText, {
            x: MARGIN_LEFT,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.bold,
            color: COLOR_BLACK
          });
          if (lineText) {
            page.drawText(lineText, {
              x: MARGIN_LEFT + labelWidth,
              y: cursorY,
              size: metrics.bodySize,
              font: fonts.regular,
              color: COLOR_BODY
            });
          }
        } else {
          page.drawText(lineText, {
            x: MARGIN_LEFT,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.regular,
            color: COLOR_BODY
          });
        }
      }
    }
    if (i < doc.skills.length - 1) {
      cursorY -= metrics.skillGap;
    }
  }

  cursorY -= metrics.sectionGapBefore;
  cursorY -= metrics.headingSize;
  if (page) {
    page.drawText('WORK EXPERIENCE', {
      x: MARGIN_LEFT,
      y: cursorY,
      size: metrics.headingSize,
      font: fonts.bold,
      color: COLOR_BLACK
    });
  }
  cursorY -= metrics.sectionGapAfter;

  const bulletIndent = 11;
  const bulletTextX = MARGIN_LEFT + 19;
  const bulletMaxWidth = CONTENT_WIDTH - 19;
  const techIndentX = MARGIN_LEFT + 10;
  const techMaxWidth = CONTENT_WIDTH - 10;

  for (let idx = 0; idx < doc.experience.length; idx += 1) {
    const entry = doc.experience[idx];
    if (!entry) {
      continue;
    }
    const periodWidth = fonts.boldItalic.widthOfTextAtSize(entry.period, metrics.bodySize);
    const leftMaxWidth = Math.max(120, CONTENT_WIDTH - periodWidth - 12);

    const companyWidth = fonts.bold.widthOfTextAtSize(entry.company, metrics.bodySize);
    const sepText = '  |  ';
    const sepWidth = fonts.regular.widthOfTextAtSize(sepText, metrics.bodySize);
    const roleFirstLimit = Math.max(40, leftMaxWidth - companyWidth - sepWidth);
    const roleLines = wrapWithFirstLineOffset(
      entry.role,
      fonts.regular,
      metrics.bodySize,
      roleFirstLimit,
      leftMaxWidth
    );

    for (let rIdx = 0; rIdx < roleLines.length; rIdx += 1) {
      const roleLine = roleLines[rIdx] ?? '';
      cursorY -= metrics.bodyLineHeight;
      if (page) {
        if (rIdx === 0) {
          page.drawText(entry.company, {
            x: MARGIN_LEFT,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.bold,
            color: COLOR_BLACK
          });
          page.drawText(sepText, {
            x: MARGIN_LEFT + companyWidth,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.regular,
            color: COLOR_SEPARATOR
          });
          if (roleLine) {
            page.drawText(roleLine, {
              x: MARGIN_LEFT + companyWidth + sepWidth,
              y: cursorY,
              size: metrics.bodySize,
              font: fonts.regular,
              color: COLOR_BODY
            });
          }
          page.drawText(entry.period, {
            x: A4_WIDTH - MARGIN_RIGHT - periodWidth,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.boldItalic,
            color: COLOR_BODY
          });
        } else {
          page.drawText(roleLine, {
            x: MARGIN_LEFT,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.regular,
            color: COLOR_BODY
          });
        }
      }
    }

    cursorY -= 1.2;
    for (const bullet of entry.bullets) {
      const bulletLines = wrapText(bullet, fonts.regular, metrics.bodySize, bulletMaxWidth);
      for (let bIdx = 0; bIdx < bulletLines.length; bIdx += 1) {
        const bulletLine = bulletLines[bIdx] ?? '';
        cursorY -= metrics.bodyLineHeight;
        if (page) {
          if (bIdx === 0) {
            page.drawCircle({
              x: MARGIN_LEFT + bulletIndent,
              y: cursorY + metrics.bodySize * 0.32,
              size: 1.65,
              color: COLOR_BODY
            });
          }
          page.drawText(bulletLine, {
            x: bulletTextX,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.regular,
            color: COLOR_BODY
          });
        }
      }
      cursorY -= metrics.bulletGap;
    }

    const techLines = wrapText(`Tech: ${entry.tech}`, fonts.italic, metrics.techSize, techMaxWidth);
    for (const techLine of techLines) {
      cursorY -= metrics.techLineHeight;
      if (page) {
        page.drawText(techLine, {
          x: techIndentX,
          y: cursorY,
          size: metrics.techSize,
          font: fonts.italic,
          color: COLOR_TECH
        });
      }
    }

    if (idx < doc.experience.length - 1) {
      cursorY -= metrics.entryGap;
    }
  }

  return A4_HEIGHT - MARGIN_TOP - cursorY;
}

function renderPage2(
  page: PDFPage | null,
  doc: TailoredCvDocument,
  fonts: CvEmbeddedFonts,
  metrics: CvLayoutMetrics
): number {
  let cursorY = A4_HEIGHT - MARGIN_TOP;

  cursorY -= metrics.headingSize;
  if (page) {
    page.drawText('KEY PROJECTS', {
      x: MARGIN_LEFT,
      y: cursorY,
      size: metrics.headingSize,
      font: fonts.bold,
      color: COLOR_BLACK
    });
  }
  cursorY -= metrics.sectionGapAfter + 1;

  const bulletIndent = 11;
  const bulletTextX = MARGIN_LEFT + 19;
  const bulletMaxWidth = CONTENT_WIDTH - 19;
  const techIndentX = MARGIN_LEFT + 10;
  const techMaxWidth = CONTENT_WIDTH - 10;

  for (let idx = 0; idx < doc.projects.length; idx += 1) {
    const project = doc.projects[idx];
    if (!project) {
      continue;
    }
    const nameWidth = fonts.bold.widthOfTextAtSize(project.name, metrics.bodySize);
    const dashText = '  –  ';
    const dashWidth = fonts.regular.widthOfTextAtSize(dashText, metrics.bodySize);
    const subFirstLimit = Math.max(80, CONTENT_WIDTH - nameWidth - dashWidth);
    const subtitleLines = wrapWithFirstLineOffset(
      project.subtitle,
      fonts.regular,
      metrics.bodySize,
      subFirstLimit,
      CONTENT_WIDTH
    );

    for (let sIdx = 0; sIdx < subtitleLines.length; sIdx += 1) {
      const subtitleLine = subtitleLines[sIdx] ?? '';
      cursorY -= metrics.bodyLineHeight;
      if (page) {
        if (sIdx === 0) {
          page.drawText(project.name, {
            x: MARGIN_LEFT,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.bold,
            color: COLOR_BLACK
          });
          page.drawText(dashText, {
            x: MARGIN_LEFT + nameWidth,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.regular,
            color: COLOR_SEPARATOR
          });
          if (subtitleLine) {
            page.drawText(subtitleLine, {
              x: MARGIN_LEFT + nameWidth + dashWidth,
              y: cursorY,
              size: metrics.bodySize,
              font: fonts.regular,
              color: COLOR_BODY
            });
          }
        } else {
          page.drawText(subtitleLine, {
            x: MARGIN_LEFT,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.regular,
            color: COLOR_BODY
          });
        }
      }
    }

    cursorY -= 1.5;
    for (const bullet of project.bullets) {
      const bulletLines = wrapText(bullet, fonts.regular, metrics.bodySize, bulletMaxWidth);
      for (let bIdx = 0; bIdx < bulletLines.length; bIdx += 1) {
        const bulletLine = bulletLines[bIdx] ?? '';
        cursorY -= metrics.bodyLineHeight;
        if (page) {
          if (bIdx === 0) {
            page.drawCircle({
              x: MARGIN_LEFT + bulletIndent,
              y: cursorY + metrics.bodySize * 0.32,
              size: 1.65,
              color: COLOR_BODY
            });
          }
          page.drawText(bulletLine, {
            x: bulletTextX,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.regular,
            color: COLOR_BODY
          });
        }
      }
      cursorY -= metrics.bulletGap + 0.5;
    }

    const techLines = wrapText(`Tech: ${project.tech}`, fonts.italic, metrics.techSize, techMaxWidth);
    for (const techLine of techLines) {
      cursorY -= metrics.techLineHeight;
      if (page) {
        page.drawText(techLine, {
          x: techIndentX,
          y: cursorY,
          size: metrics.techSize,
          font: fonts.italic,
          color: COLOR_TECH
        });
      }
    }

    if (idx < doc.projects.length - 1) {
      cursorY -= metrics.entryGap + 2;
    }
  }

  cursorY -= metrics.sectionGapBefore + 4;
  cursorY -= metrics.headingSize;
  if (page) {
    page.drawText('EDUCATION', {
      x: MARGIN_LEFT,
      y: cursorY,
      size: metrics.headingSize,
      font: fonts.bold,
      color: COLOR_BLACK
    });
  }
  cursorY -= metrics.sectionGapAfter;

  cursorY -= metrics.bodyLineHeight;
  if (page) {
    const instWidth = fonts.bold.widthOfTextAtSize(doc.educationInstitution, metrics.bodySize);
    page.drawText(doc.educationInstitution, {
      x: MARGIN_LEFT,
      y: cursorY,
      size: metrics.bodySize,
      font: fonts.bold,
      color: COLOR_BLACK
    });
    page.drawText(`, ${doc.educationCity}`, {
      x: MARGIN_LEFT + instWidth,
      y: cursorY,
      size: metrics.bodySize,
      font: fonts.regular,
      color: COLOR_BODY
    });
  }

  const credLines = wrapText(
    doc.educationCredentials,
    fonts.regular,
    metrics.bodySize,
    CONTENT_WIDTH
  );
  for (const credLine of credLines) {
    cursorY -= metrics.bodyLineHeight;
    if (page) {
      page.drawText(credLine, {
        x: MARGIN_LEFT,
        y: cursorY,
        size: metrics.bodySize,
        font: fonts.regular,
        color: COLOR_BODY
      });
    }
  }

  cursorY -= metrics.sectionGapBefore + 4;
  cursorY -= metrics.headingSize;
  if (page) {
    page.drawText('LANGUAGES', {
      x: MARGIN_LEFT,
      y: cursorY,
      size: metrics.headingSize,
      font: fonts.bold,
      color: COLOR_BLACK
    });
  }
  cursorY -= metrics.sectionGapAfter;

  for (const lang of doc.languages) {
    const labelText = `${lang.language}: `;
    const labelWidth = fonts.bold.widthOfTextAtSize(labelText, metrics.bodySize);
    const firstLimit = Math.max(80, CONTENT_WIDTH - labelWidth);
    const profLines = wrapWithFirstLineOffset(
      lang.proficiency,
      fonts.regular,
      metrics.bodySize,
      firstLimit,
      CONTENT_WIDTH
    );

    for (let lIdx = 0; lIdx < profLines.length; lIdx += 1) {
      const profLine = profLines[lIdx] ?? '';
      cursorY -= metrics.bodyLineHeight;
      if (page) {
        if (lIdx === 0) {
          page.drawText(labelText, {
            x: MARGIN_LEFT,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.bold,
            color: COLOR_BLACK
          });
          if (profLine) {
            page.drawText(profLine, {
              x: MARGIN_LEFT + labelWidth,
              y: cursorY,
              size: metrics.bodySize,
              font: fonts.regular,
              color: COLOR_BODY
            });
          }
        } else {
          page.drawText(profLine, {
            x: MARGIN_LEFT,
            y: cursorY,
            size: metrics.bodySize,
            font: fonts.regular,
            color: COLOR_BODY
          });
        }
      }
    }
  }

  return A4_HEIGHT - MARGIN_TOP - cursorY;
}

function selectMetricsForPage(
  measureFn: (metrics: CvLayoutMetrics) => number
): CvLayoutMetrics {
  for (const pass of CONDENSATION_PASSES) {
    if (measureFn(pass) <= AVAILABLE_HEIGHT) {
      return pass;
    }
  }
  return CONDENSATION_PASSES[CONDENSATION_PASSES.length - 1] as CvLayoutMetrics;
}

export async function renderTailoredCvPdfBytes(
  doc: TailoredCvDocument,
  fontBuffers: CvFontBuffers
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  pdfDoc.setTitle('Vu Vo Hoang — Senior Software Engineer');
  pdfDoc.setAuthor('Vu Vo Hoang');
  pdfDoc.setSubject(doc.headline);
  pdfDoc.setCreator('profile.hexbox.vn');
  pdfDoc.setProducer('profile.hexbox.vn');

  const embeddedFonts: CvEmbeddedFonts = {
    regular: await pdfDoc.embedFont(fontBuffers.regular, { subset: true }),
    bold: await pdfDoc.embedFont(fontBuffers.bold, { subset: true }),
    italic: await pdfDoc.embedFont(fontBuffers.italic, { subset: true }),
    boldItalic: await pdfDoc.embedFont(fontBuffers.boldItalic, { subset: true })
  };

  const page1Metrics = selectMetricsForPage((pass) => renderPage1(null, doc, embeddedFonts, pass));
  const page2Metrics = selectMetricsForPage((pass) => renderPage2(null, doc, embeddedFonts, pass));

  const page1 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  const usedPage1Height = renderPage1(page1, doc, embeddedFonts, page1Metrics);
  if (usedPage1Height > AVAILABLE_HEIGHT + 2) {
    throw new Error(`Page 1 exceeded A4 vertical bounds (${usedPage1Height.toFixed(1)}pt)`);
  }

  const page2 = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  const usedPage2Height = renderPage2(page2, doc, embeddedFonts, page2Metrics);
  if (usedPage2Height > AVAILABLE_HEIGHT + 2) {
    throw new Error(`Page 2 exceeded A4 vertical bounds (${usedPage2Height.toFixed(1)}pt)`);
  }

  if (pdfDoc.getPageCount() !== 2) {
    throw new Error(`Expected exact 2-page PDF, received ${pdfDoc.getPageCount()}`);
  }

  return pdfDoc.save();
}
