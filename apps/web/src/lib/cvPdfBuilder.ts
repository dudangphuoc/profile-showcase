import profileJson from '@content/profile.json';
import type { CvFontBuffers } from '../types/CvFontBuffers';
import type { GeneratedCvResult } from '../types/GeneratedCvResult';
import type { PublicProfileData } from '../types/PublicProfileData';
import type { TailoredCvDocument } from '../types/TailoredCvDocument';
import { streamCopilotChat } from './copilotClient';
import {
  composeTailoredCvDocument as composeFromProfile,
  renderTailoredCvPdfBytes,
  stripMarkdownFormatting
} from './cvPdfCore';

const profile = profileJson as PublicProfileData;
let cachedFontsPromise: Promise<CvFontBuffers> | null = null;

function buildTailoredSummaryPrompt(jobDescription: string, targetRole: string): string {
  return [
    'Rewrite a concise 3-sentence professional CV summary strictly from the verified profile facts in context.',
    'Do not invent companies, metrics, dates, or technologies. Return plain text only without markdown, headings, or bullet points.',
    targetRole ? `Target Role: ${targetRole}` : '',
    `Job Description: ${jobDescription.slice(0, 2500)}`
  ]
    .filter(Boolean)
    .join('\n');
}

async function fetchFontBytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url, { cache: 'force-cache' });
  if (!response.ok) {
    throw new Error(`Failed to load font ${url}: HTTP ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

function loadLatoFonts(): Promise<CvFontBuffers> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      fetchFontBytes('/fonts/Lato-regular.ttf'),
      fetchFontBytes('/fonts/Lato-bold.ttf'),
      fetchFontBytes('/fonts/Lato-italic.ttf'),
      fetchFontBytes('/fonts/Lato-boldItalic.ttf')
    ])
      .then(([regular, bold, italic, boldItalic]) => ({
        regular,
        bold,
        italic,
        boldItalic
      }))
      .catch((error) => {
        cachedFontsPromise = null;
        throw error;
      });
  }
  return cachedFontsPromise;
}

async function requestTailoredSummary(
  jobDescription: string,
  targetRole: string
): Promise<string | undefined> {
  try {
    const response = await Promise.race([
      streamCopilotChat({
        question: buildTailoredSummaryPrompt(jobDescription, targetRole)
      }),
      new Promise<null>((resolve) => {
        window.setTimeout(() => resolve(null), 9000);
      })
    ]);

    if (response && response.ok && response.answer.length >= 50) {
      return stripMarkdownFormatting(response.answer);
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function composeTailoredCvDocument(
  jobDescription: string,
  targetRole: string,
  tailoredSummaryOverride?: string
): TailoredCvDocument {
  return composeFromProfile(profile, jobDescription, targetRole, tailoredSummaryOverride);
}

export { renderTailoredCvPdfBytes };

export async function generateTailoredCvPdf(
  jobDescription: string,
  targetRole: string
): Promise<GeneratedCvResult> {
  const [fonts, summaryOverride] = await Promise.all([
    loadLatoFonts(),
    requestTailoredSummary(jobDescription, targetRole)
  ]);

  const docModel = composeTailoredCvDocument(jobDescription, targetRole, summaryOverride);
  const pdfBytes = await renderTailoredCvPdfBytes(docModel, fonts);

  return {
    pdfBytes,
    filename: 'CV_Vu_Vo_Hoang.pdf',
    pageCount: 2,
    matchedKeywords: docModel.matchedKeywords.join(', ')
  };
}
