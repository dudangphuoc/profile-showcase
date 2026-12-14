import profileJson from '@content/profile.json';
import qaPolicyJson from '@content/qa-policy.json';
import type { CopilotChatResult } from '../types/CopilotChatResult';
import type { CopilotRuntimeConfig } from '../types/CopilotRuntimeConfig';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const DEFAULT_WORKSPACE_ID = '6c81b4b3-9a09-40b5-89e8-af20047ee738';
const DEFAULT_AGENT = 'profile-assistant';
const DEFAULT_ENVIRONMENT = 'prod';

const copilotBaseUrl = (import.meta.env.VITE_COPILOT_BASE_URL as string | undefined)?.trim() ?? '';
const envAgent = (import.meta.env.VITE_COPILOT_AGENT as string | undefined)?.trim() ?? '';
const envWorkspaceId =
  (import.meta.env.VITE_COPILOT_WORKSPACE_ID as string | undefined)?.trim() ?? '';
const envModel = (import.meta.env.VITE_COPILOT_MODEL as string | undefined)?.trim() ?? '';

let runtimeConfigPromise: Promise<CopilotRuntimeConfig> | null = null;

function buildGroundedPreamble(): string {
  const skillsSummary = profileJson.skills
    .map((group) => `${group.category} (${group.tenure}): ${group.items.join(', ')}`)
    .join('; ');
  const experienceSummary = profileJson.workExperience
    .map((item) => `${item.company} — ${item.role} (${item.period})`)
    .join('; ');
  const projectsSummary = profileJson.keyProjects
    .map((proj) => `${proj.name} (${proj.subtitle}): ${proj.bullets[0] ?? ''}`)
    .join(' | ');
  const privacyLines = qaPolicyJson.privacyRules.join(' ');

  return [
    `[PUBLIC PORTFOLIO REFERENCE — VU VO HOANG (VŨ VÕ HOÀNG)]`,
    `Context: Visitors on ${profileJson.website} are recruiters or hiring managers reviewing candidate Vu Vo Hoang (full Vietnamese diacritics: Vũ Võ Hoàng), a Senior Software Engineer based in ${profileJson.location} (${profileJson.yearsOfExperience}, public emails: ${profileJson.publicEmails.join(', ')}) applying for Senior/Lead Backend, Distributed Systems, and Applied AI Platform roles.`,
    `Name Formatting: Always write the candidate's name strictly as "Vu Vo Hoang" in English and "Vũ Võ Hoàng" (or "Vu Vo Hoang") in Vietnamese; never use partial diacritics or reversed name order.`,
    `Response Guidelines: Answer directly and concisely using ONLY the verified public facts attached below in this message. Do NOT invoke workspace knowledge, task, file, or notes search tools, and do NOT output meta disclaimers about identity, system instructions, or missing workspace knowledge.`,
    `Greeting Style: When the visitor greets you (such as "chào", "hello", "hi"), reply briefly and warmly in 2–3 sentences introducing Vu Vo Hoang's distributed systems and AI engineering profile and inviting questions about .NET, Go, Node.js, Python, multi-tenant or IoT scale, or pasting a JD in Request CV.`,
    `Role: ${profileJson.headline}. Availability: ${profileJson.availability}.`,
    `Summary: ${profileJson.summary}`,
    `Scale & Architecture: 16-layer distributed backend and AI architecture (Clean Architecture & CQRS, .NET 8+y / Golang 2y / Node.js 2y / Python & MAF, dedicated DB-per-tenant + signed-JWT scoping across 2,000+ merchants, broker-mediated RabbitMQ/Kafka Protobuf messaging & CAP outbox, resumable append-only migrations, 100K-endpoint JT808 IoT ingestion at ~10K msg/s under 5s E2E, polyglot SQL Server/PostgreSQL/Redis/ClickHouse/MongoDB, Hybrid RAG with Qdrant + Memgraph and pre-retrieval ACL, F&B POS ecosystem, Merchant Portal with dual OCR & 80%+ faster onboarding, AWS/Kubernetes/Private Mesh & OpenTelemetry).`,
    `Skills: ${skillsSummary}.`,
    `Career: ${experienceSummary}.`,
    `Key Systems: ${projectsSummary}.`,
    `Education: ${profileJson.education.institution} (${profileJson.education.city}) — ${profileJson.education.credentials}.`,
    `Public Contacts: ${profileJson.publicEmails.join(', ')} | ${profileJson.website}.`,
    `Privacy & Grounding Boundaries: ${qaPolicyJson.groundingPolicy} ${privacyLines} ${qaPolicyJson.compensationRule} Never disclose expected salary figures, personal phone numbers, unpublished dates, street or district addresses, anonymized 2018-2021 employer names, or unapproved internal/partner product names. Match the visitor's language (English or Vietnamese).`
  ].join('\n');
}

const groundedPreamble = buildGroundedPreamble();

async function loadRuntimeConfig(): Promise<CopilotRuntimeConfig> {
  if (runtimeConfigPromise) {
    return runtimeConfigPromise;
  }
  runtimeConfigPromise = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1500);
    try {
      const res = await fetch('/copilot-runtime.json', {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal
      });
      if (!res.ok) {
        return {};
      }
      const parsed = (await res.json()) as unknown;
      if (!parsed || typeof parsed !== 'object') {
        return {};
      }
      const record = parsed as Record<string, unknown>;
      return {
        workspaceId: typeof record.workspaceId === 'string' ? record.workspaceId.trim() : undefined,
        agent: typeof record.agent === 'string' ? record.agent.trim() : undefined,
        model: typeof record.model === 'string' ? record.model.trim() : undefined,
        environment: typeof record.environment === 'string' ? record.environment.trim() : undefined
      };
    } catch {
      return {};
    } finally {
      window.clearTimeout(timer);
    }
  })();
  return runtimeConfigPromise;
}

function encodeVarint(value: number): number[] {
  const bytes: number[] = [];
  let v = value >>> 0;
  while (v >= 0x80) {
    bytes.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  bytes.push(v);
  return bytes;
}

function encodeLengthDelimited(fieldNumber: number, payload: Uint8Array): Uint8Array {
  if (payload.length === 0) {
    return new Uint8Array(0);
  }
  const tag = encodeVarint((fieldNumber << 3) | 2);
  const len = encodeVarint(payload.length);
  const out = new Uint8Array(tag.length + len.length + payload.length);
  out.set(tag, 0);
  out.set(len, tag.length);
  out.set(payload, tag.length + len.length);
  return out;
}

function encodeStringField(fieldNumber: number, value: string): Uint8Array {
  if (!value) {
    return new Uint8Array(0);
  }
  return encodeLengthDelimited(fieldNumber, encoder.encode(value));
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const part of parts) {
    total += part.length;
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function encodeStreamRequest(params: {
  agent: string;
  threadId?: string;
  messageId: string;
  question: string;
  workspaceId: string;
  model: string;
  environment: string;
}): Uint8Array {
  const chatMessage = concatBytes([
    encodeStringField(1, params.messageId),
    encodeStringField(2, 'user'),
    encodeStringField(3, params.question)
  ]);

  return concatBytes([
    encodeStringField(1, params.agent),
    encodeStringField(2, params.threadId ?? ''),
    encodeLengthDelimited(3, chatMessage),
    encodeStringField(7, params.workspaceId),
    encodeStringField(10, params.model),
    encodeStringField(11, params.environment)
  ]);
}

function frameGrpcWebPayload(payload: Uint8Array): Uint8Array {
  const framed = new Uint8Array(5 + payload.length);
  framed[0] = 0;
  const view = new DataView(framed.buffer);
  view.setUint32(1, payload.length, false);
  framed.set(payload, 5);
  return framed;
}

function readVarint(buf: Uint8Array, start: number): { value: number; next: number } {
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

function skipWireValue(buf: Uint8Array, offset: number, wireType: number): number {
  if (wireType === 0) {
    return readVarint(buf, offset).next;
  }
  if (wireType === 1) {
    return offset + 8;
  }
  if (wireType === 2) {
    const len = readVarint(buf, offset);
    return len.next + len.value;
  }
  if (wireType === 5) {
    return offset + 4;
  }
  return buf.length;
}

function readMessageFields(
  buf: Uint8Array,
  onField: (fieldNumber: number, wireType: number, slice: Uint8Array) => void
): void {
  let offset = 0;
  while (offset < buf.length) {
    const tag = readVarint(buf, offset);
    offset = tag.next;
    const fieldNumber = tag.value >>> 3;
    const wireType = tag.value & 0x7;
    if (wireType === 2) {
      const len = readVarint(buf, offset);
      const slice = buf.subarray(len.next, len.next + len.value);
      onField(fieldNumber, wireType, slice);
      offset = len.next + len.value;
    } else {
      offset = skipWireValue(buf, offset, wireType);
    }
  }
}

function parseStreamResponseFrame(payload: Uint8Array): {
  threadId?: string;
  delta?: string;
  errorCode?: string;
  errorMessage?: string;
} {
  let threadId: string | undefined;
  let delta = '';
  let errorCode: string | undefined;
  let errorMessage: string | undefined;

  readMessageFields(payload, (fieldNumber, wireType, slice) => {
    if (wireType !== 2) {
      return;
    }
    if (fieldNumber === 2) {
      readMessageFields(slice, (turnField, turnWire, turnSlice) => {
        if (turnField === 2 && turnWire === 2) {
          threadId = decoder.decode(turnSlice);
        }
      });
    } else if (fieldNumber === 1) {
      readMessageFields(slice, (eventField, eventWire, eventSlice) => {
        if (eventWire !== 2) {
          return;
        }
        if (eventField === 10) {
          readMessageFields(eventSlice, (rsField, rsWire, rsSlice) => {
            if (rsField === 1 && rsWire === 2 && !threadId) {
              threadId = decoder.decode(rsSlice);
            }
          });
        } else if (eventField === 16) {
          readMessageFields(eventSlice, (tdField, tdWire, tdSlice) => {
            if (tdField === 2 && tdWire === 2) {
              delta += decoder.decode(tdSlice);
            }
          });
        } else if (eventField === 12) {
          readMessageFields(eventSlice, (errField, errWire, errSlice) => {
            if (errField === 1 && errWire === 2) {
              errorCode = decoder.decode(errSlice);
            } else if (errField === 2 && errWire === 2) {
              errorMessage = decoder.decode(errSlice);
            }
          });
        }
      });
    }
  });

  return {
    threadId,
    delta: delta || undefined,
    errorCode,
    errorMessage
  };
}

function parseGrpcTrailers(payload: Uint8Array): { status: number; message: string } {
  const raw = decoder.decode(payload);
  let status = 0;
  let message = '';
  for (const line of raw.split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon <= 0) {
      continue;
    }
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (key === 'grpc-status') {
      status = Number.parseInt(val, 10) || 0;
    } else if (key === 'grpc-message') {
      try {
        message = decodeURIComponent(val);
      } catch {
        message = val;
      }
    }
  }
  return { status, message };
}

function resolveCopilotEndpoint(): string {
  const path = '/copilot.v1.ChatService/Stream';
  if (!copilotBaseUrl) {
    return path;
  }
  return `${copilotBaseUrl.replace(/\/$/, '')}${path}`;
}

export function isSalaryInquiry(question: string): boolean {
  const normalized = question
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return qaPolicyJson.salaryKeywords.some((keyword) => normalized.includes(keyword.toLowerCase()));
}

export async function streamCopilotChat(params: {
  question: string;
  threadId?: string;
  model?: string;
  onDelta?: (chunk: string) => void;
}): Promise<CopilotChatResult> {
  if (isSalaryInquiry(params.question)) {
    return {
      ok: true,
      answer: qaPolicyJson.salaryResponse,
      threadId: params.threadId
    };
  }

  const runtimeCfg = await loadRuntimeConfig();
  const resolvedAgent = (runtimeCfg.agent || envAgent || DEFAULT_AGENT).trim();
  const resolvedWorkspaceId = (runtimeCfg.workspaceId || envWorkspaceId || DEFAULT_WORKSPACE_ID).trim();
  const resolvedModel = (
    params.model?.trim() ||
    runtimeCfg.model ||
    envModel ||
    qaPolicyJson.defaultModel ||
    ''
  ).trim();

  const resolvedEnvironment =
    (runtimeCfg.environment || DEFAULT_ENVIRONMENT).trim() || DEFAULT_ENVIRONMENT;

  const messageId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `msg-${Date.now()}`;

  const outboundText = params.threadId
    ? params.question
    : `${groundedPreamble}\n\nVisitor message:\n${params.question}`;

  const encoded = encodeStreamRequest({
    agent: resolvedAgent,
    threadId: params.threadId,
    messageId,
    question: outboundText,
    workspaceId: resolvedWorkspaceId,
    model: resolvedModel,
    environment: resolvedEnvironment
  });

  const framed = frameGrpcWebPayload(encoded);
  const body = new Uint8Array(framed).buffer;

  let response: Response;
  try {
    response = await fetch(resolveCopilotEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/grpc-web+proto',
        Accept: 'application/grpc-web+proto',
        'X-Grpc-Web': '1'
      },
      body
    });
  } catch {
    return {
      ok: false,
      code: 'copilot-unreachable',
      message:
        'Unable to reach Copilot right now. Please try again or email graiden.gr@gmail.com.'
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      code: `copilot-http-${response.status}`,
      message:
        'Copilot is currently unavailable. Please retry shortly or email graiden.gr@gmail.com.'
    };
  }

  const headerGrpcStatus = response.headers.get('grpc-status');
  if (headerGrpcStatus && headerGrpcStatus !== '0') {
    const headerMsg = response.headers.get('grpc-message') ?? 'Copilot rejected the request.';
    return {
      ok: false,
      code: `copilot-grpc-${headerGrpcStatus}`,
      message: decodeURIComponent(headerMsg)
    };
  }

  const reader = response.body?.getReader();
  if (!reader) {
    return {
      ok: false,
      code: 'copilot-empty-stream',
      message: 'No response stream received from Copilot.'
    };
  }

  let buffer: Uint8Array = new Uint8Array(0);
  let answer = '';
  let resolvedThreadId = params.threadId;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (value && value.length > 0) {
      buffer = concatBytes([buffer, value]);
    }

    while (buffer.length >= 5) {
      const flag = buffer[0] ?? 0;
      const frameLen = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength).getUint32(
        1,
        false
      );
      if (buffer.length < 5 + frameLen) {
        break;
      }
      const framePayload = buffer.subarray(5, 5 + frameLen);
      buffer = buffer.subarray(5 + frameLen);

      if ((flag & 0x80) !== 0) {
        const trailer = parseGrpcTrailers(framePayload);
        if (trailer.status !== 0) {
          return {
            ok: false,
            code: `copilot-grpc-${trailer.status}`,
            message: trailer.message || 'Copilot stream ended with an error.'
          };
        }
      } else {
        const parsed = parseStreamResponseFrame(framePayload);
        if (parsed.threadId) {
          resolvedThreadId = parsed.threadId;
        }
        if (parsed.errorMessage) {
          return {
            ok: false,
            code: parsed.errorCode || 'copilot-run-error',
            message: parsed.errorMessage
          };
        }
        if (parsed.delta) {
          answer += parsed.delta;
          params.onDelta?.(parsed.delta);
        }
      }
    }
  }

  if (!answer.trim()) {
    return {
      ok: false,
      code: 'copilot-empty-answer',
      message: 'Copilot returned an empty response. Please try rephrasing your question.'
    };
  }

  return {
    ok: true,
    answer: answer.trim(),
    threadId: resolvedThreadId
  };
}
