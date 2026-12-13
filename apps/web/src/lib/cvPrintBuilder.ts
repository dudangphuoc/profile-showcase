import cvTemplateJson from '@content/cv-template.json';
import profileJson from '@content/profile.json';
import type { GeneratedCvMeta } from '../types/GeneratedCvMeta';
import type { PublicProfileData } from '../types/PublicProfileData';
import { streamCopilotChat } from './copilotClient';

const profile = profileJson as PublicProfileData;

const KEYWORD_ALIASES: Record<string, string[]> = {
  '.net': ['.net', 'c#', 'asp.net', 'ef core', 'dotnet'],
  golang: ['golang', 'go ', 'gin', 'fiber', 'echo', 'grpc', 'protobuf'],
  'node.js': ['node', 'nodejs', 'nestjs', 'express', 'typescript', 'next.js'],
  python: ['python'],
  ai: ['ai', 'llm', 'rag', 'agent', 'maf', 'mcp', 'qdrant', 'memgraph'],
  kubernetes: ['kubernetes', 'k8s', 'aws', 'docker', 'cloud', 'opentelemetry'],
  iot: ['iot', 'telemetry', 'jt808', 'gps', 'kafka', 'rabbitmq', 'real-time'],
  'multi-tenant': ['multi-tenant', 'tenant', 'rls', 'postgresql', 'pos', 'saas']
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractMatchedKeywords(jobDescription: string, targetRole: string): string[] {
  const haystack = `${targetRole} ${jobDescription}`.toLowerCase();
  const matched: string[] = [];
  for (const [label, aliases] of Object.entries(KEYWORD_ALIASES)) {
    if (aliases.some((alias) => haystack.includes(alias))) {
      matched.push(label);
    }
  }
  return matched;
}

function buildTailoredSummaryPrompt(jobDescription: string, targetRole: string): string {
  return [
    'Rewrite a concise 3-sentence professional CV summary strictly from the verified profile facts in context.',
    'Do not invent companies, metrics, dates, or technologies. Return plain text only without markdown or bullet points.',
    targetRole ? `Target Role: ${targetRole}` : '',
    `Job Description: ${jobDescription.slice(0, 2500)}`
  ]
    .filter(Boolean)
    .join('\n');
}

function renderPrintableCvHtml(params: {
  headline: string;
  summary: string;
  matchedKeywords: string[];
}): string {
  const lowerMatches = params.matchedKeywords.map((k) => k.toLowerCase());
  const visibleSkills = profile.skills.filter((group) => {
    if (group.coreResumeGroup) {
      return true;
    }
    const blob = `${group.category} ${group.items.join(' ')}`.toLowerCase();
    return lowerMatches.some((kw) => blob.includes(kw.replace('.js', '')));
  });

  const skillsHtml = visibleSkills
    .map(
      (group) =>
        `<div class="skill-row"><strong>${escapeHtml(group.category)} (${escapeHtml(group.tenure)}):</strong> ${escapeHtml(group.items.join(', '))}</div>`
    )
    .join('');

  const workHtml = profile.workExperience
    .map(
      (entry) => `
      <article class="cv-entry">
        <div class="entry-head">
          <div><strong>${escapeHtml(entry.company)}</strong> — ${escapeHtml(entry.role)}</div>
          <div class="period">${escapeHtml(entry.period)}</div>
        </div>
        <ul>${entry.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
        <p class="tech"><strong>Tech:</strong> ${escapeHtml(entry.tech)}</p>
      </article>`
    )
    .join('');

  const projectsHtml = profile.keyProjects
    .map(
      (proj) => `
      <article class="cv-entry">
        <div class="entry-head">
          <div><strong>${escapeHtml(proj.name)}</strong> — ${escapeHtml(proj.subtitle)}</div>
        </div>
        <ul>${proj.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
        <p class="tech"><strong>Tech:</strong> ${escapeHtml(proj.tech)}</p>
      </article>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CV_Vu_Vo_Hoang</title>
  <style>
    @page { size: A4 portrait; margin: 12mm 14mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Lato', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; color: #111827; font-size: 9.4pt; line-height: 1.38; margin: 0; background: #fff; }
    header { border-bottom: 1.5px solid #111827; padding-bottom: 6px; margin-bottom: 10px; }
    h1 { font-size: 17pt; letter-spacing: 0.06em; margin: 0; }
    .headline { font-size: 9.8pt; font-weight: 700; color: #1f2937; margin-top: 2px; }
    .meta { font-size: 8.6pt; color: #4b5563; margin-top: 3px; }
    h2 { font-size: 10pt; text-transform: uppercase; letter-spacing: 0.08em; border-bottom: 1px solid #d1d5db; padding-bottom: 2px; margin: 10px 0 6px; break-after: avoid; }
    p { margin: 0 0 5px; }
    .skill-row { margin-bottom: 3px; }
    .cv-entry { margin-bottom: 8px; break-inside: avoid; }
    .entry-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-bottom: 3px; break-after: avoid; }
    .period { font-size: 8.8pt; color: #4b5563; white-space: nowrap; }
    ul { margin: 0 0 4px 16px; padding: 0; }
    li { margin-bottom: 2px; }
    .tech { font-size: 8.6pt; color: #374151; }
    @media screen {
      body { max-width: 210mm; margin: 16px auto; padding: 14mm; box-shadow: 0 10px 30px rgba(0,0,0,0.12); }
      .print-bar { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 12px; }
      .print-btn { background: #111827; color: #fff; border: 0; padding: 8px 14px; border-radius: 6px; font-size: 12px; cursor: pointer; }
    }
    @media print { .print-bar { display: none; } }
  </style>
</head>
<body>
  <div class="print-bar">
    <button class="print-btn" onclick="window.print()">Save / Print A4 PDF</button>
  </div>
  <header>
    <h1>${escapeHtml(profile.cvHeaderName)}</h1>
    <div class="headline">${escapeHtml(params.headline)}</div>
    <div class="meta">${escapeHtml(profile.location)}  |  ${escapeHtml(profile.publicEmails.join('  |  '))}  |  ${escapeHtml(profile.website)}</div>
  </header>
  <section>
    <h2>${escapeHtml(cvTemplateJson.sectionTitles.summary)}</h2>
    <p>${escapeHtml(params.summary)}</p>
  </section>
  <section>
    <h2>${escapeHtml(cvTemplateJson.sectionTitles.skills)}</h2>
    ${skillsHtml}
  </section>
  <section>
    <h2>${escapeHtml(cvTemplateJson.sectionTitles.experience)}</h2>
    ${workHtml}
  </section>
  <section>
    <h2>${escapeHtml(cvTemplateJson.sectionTitles.projects)}</h2>
    ${projectsHtml}
  </section>
  <section class="cv-entry">
    <h2>${escapeHtml(cvTemplateJson.sectionTitles.education)} &amp; ${escapeHtml(cvTemplateJson.sectionTitles.languages)}</h2>
    <p><strong>${escapeHtml(profile.education.institution)}</strong> (${escapeHtml(profile.education.city)}) — ${escapeHtml(profile.education.credentials)}</p>
    ${profile.languages.map((lang) => `<p><strong>${escapeHtml(lang.language)}:</strong> ${escapeHtml(lang.proficiency)}</p>`).join('')}
  </section>
</body>
</html>`;
}

export async function generatePrintableTailoredCv(
  jobDescription: string,
  targetRole: string
): Promise<{ html: string; meta: GeneratedCvMeta }> {
  const matchedKeywords = extractMatchedKeywords(jobDescription, targetRole);
  let tailoredSummary = profile.summary;

  const copilotResponse = await streamCopilotChat({
    question: buildTailoredSummaryPrompt(jobDescription, targetRole)
  });

  if (copilotResponse.ok && copilotResponse.answer.length >= 60) {
    tailoredSummary = copilotResponse.answer.replace(/\s+/g, ' ').trim();
  }

  const headline = targetRole.trim()
    ? `${targetRole.trim()}  |  ${profile.cvHeadline}`
    : profile.cvHeadline;

  const html = renderPrintableCvHtml({
    headline,
    summary: tailoredSummary,
    matchedKeywords
  });

  return {
    html,
    meta: {
      filename: 'CV_Vu_Vo_Hoang.pdf',
      pageCount: '2',
      matchedKeywords: matchedKeywords.join(', ')
    }
  };
}
