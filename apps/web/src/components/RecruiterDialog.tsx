import * as Dialog from '@radix-ui/react-dialog';
import * as Tabs from '@radix-ui/react-tabs';
import { Check, CheckCircle2, Copy, Download, Mail, RotateCcw, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { CONVERSATION_SUGGESTIONS } from '../data/showcaseData';
import {
  clearPersistedChatSession,
  createDefaultIntroMessage,
  loadPersistedChatSession,
  savePersistedChatSession
} from '../lib/chatSessionStorage';
import { cn } from '../lib/cn';
import { streamCopilotChat } from '../lib/copilotClient';
import type { ChatMessage } from '../types/ChatMessage';
import type { DialogTabId } from '../types/DialogTabId';
import type { GeneratedCvMeta } from '../types/GeneratedCvMeta';
import type { RecruiterDialogProps } from '../types/RecruiterDialogProps';
import { MarkdownMessage } from './MarkdownMessage';

function isStaleThreadError(code: string, message: string): boolean {
  const lower = message.toLowerCase();
  return code === 'copilot-grpc-5' || lower.includes('not_found') || lower.includes('not found');
}

export function RecruiterDialog({
  open,
  activeTab,
  onOpenChange,
  onTabChange
}: RecruiterDialogProps) {
  const initialSession = useRef(loadPersistedChatSession());
  const [chatThreadId, setChatThreadId] = useState<string | undefined>(
    initialSession.current?.sessionKey
  );
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialSession.current?.messages ?? [createDefaultIntroMessage()]
  );

  const [targetRole, setTargetRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [generating, setGenerating] = useState(false);
  const [cvNotice, setCvNotice] = useState('');
  const [cvMeta, setCvMeta] = useState<GeneratedCvMeta | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const chatListRef = useRef<HTMLDivElement | null>(null);
  const shouldScrollToBottomRef = useRef(false);

  useEffect(() => {
    if (shouldScrollToBottomRef.current && chatListRef.current) {
      chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
      if (!asking) {
        shouldScrollToBottomRef.current = false;
      }
    }
  }, [messages, asking]);

  const revokeActivePreviewUrl = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  };

  useEffect(() => {
    if (!open && previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
      setCvMeta(null);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactCompany, setContactCompany] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactFeedback, setContactFeedback] = useState('');
  const [copiedEmail, setCopiedEmail] = useState('');

  const handleResetChat = () => {
    if (asking) {
      return;
    }
    clearPersistedChatSession();
    setChatThreadId(undefined);
    setMessages([createDefaultIntroMessage()]);
    setQuestion('');
  };

  const submitQuestion = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || asking) {
      return;
    }

    const userId = `u-${Date.now()}`;
    const assistantId = `a-${Date.now() + 1}`;
    const nextWithPending: ChatMessage[] = [
      ...messages,
      { id: userId, role: 'user', text: trimmed },
      { id: assistantId, role: 'assistant', text: '' }
    ];
    shouldScrollToBottomRef.current = true;
    setMessages(nextWithPending);
    savePersistedChatSession(chatThreadId, nextWithPending);
    setQuestion('');
    setAsking(true);

    const runAttempt = async (threadIdToUse: string | undefined) =>
      streamCopilotChat({
        question: trimmed,
        threadId: threadIdToUse,
        onDelta: (chunk) => {
          setMessages((prev) =>
            prev.map((item) =>
              item.id === assistantId ? { ...item, text: item.text + chunk } : item
            )
          );
        }
      });

    try {
      let activeThread = chatThreadId;
      let result = await runAttempt(activeThread);

      if (!result.ok && activeThread && isStaleThreadError(result.code, result.message)) {
        activeThread = undefined;
        setChatThreadId(undefined);
        setMessages((prev) =>
          prev.map((item) => (item.id === assistantId ? { ...item, text: '' } : item))
        );
        result = await runAttempt(undefined);
      }

      if (result.ok) {
        const nextThreadId = result.threadId || activeThread;
        setChatThreadId(nextThreadId);
        const finalized = nextWithPending.map((item) =>
          item.id === assistantId ? { ...item, text: result.answer } : item
        );
        setMessages(finalized);
        savePersistedChatSession(nextThreadId, finalized);
      } else {
        const finalized = nextWithPending.map((item) =>
          item.id === assistantId ? { ...item, text: result.message } : item
        );
        setMessages(finalized);
        savePersistedChatSession(activeThread, finalized);
      }
    } catch {
      const finalized = nextWithPending.map((item) =>
        item.id === assistantId
          ? {
              ...item,
              text: 'Connection was interrupted. Please try again or email graiden.gr@gmail.com.'
            }
          : item
      );
      setMessages(finalized);
      savePersistedChatSession(chatThreadId, finalized);
    } finally {
      setAsking(false);
    }
  };

  const handleAskSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitQuestion(question);
  };

  const handleGenerateCv = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCvNotice('');
    revokeActivePreviewUrl();
    setCvMeta(null);

    if (jobDescription.trim().length < 30) {
      setCvNotice(
        'Please include at least 30 characters describing the role so the résumé can be focused accurately.'
      );
      return;
    }

    setGenerating(true);
    try {
      const { generateTailoredCvPdf } = await import('../lib/cvPdfBuilder');
      const generated = await generateTailoredCvPdf(jobDescription.trim(), targetRole);
      const blob = new Blob([new Uint8Array(generated.pdfBytes)], { type: 'application/pdf' });
      const previewUrl = URL.createObjectURL(blob);
      previewUrlRef.current = previewUrl;

      const anchor = document.createElement('a');
      anchor.href = previewUrl;
      anchor.download = generated.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setCvMeta({
        filename: generated.filename,
        pageCount: generated.pageCount,
        matchedKeywords: generated.matchedKeywords,
        previewUrl
      });
    } catch {
      setCvNotice('Unable to prepare the A4 PDF résumé right now. Please try again shortly.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(email);
      window.setTimeout(() => setCopiedEmail(''), 2000);
    } catch {
      setCopiedEmail('');
    }
  };

  const handleContactSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const subject = encodeURIComponent(
      `[Profile Inquiry] ${contactName.trim()}${contactCompany.trim() ? ` — ${contactCompany.trim()}` : ''}`
    );
    const body = encodeURIComponent(
      `From: ${contactName.trim()} (${contactEmail.trim()})\nCompany: ${contactCompany.trim() || 'N/A'}\n\n${contactMessage.trim()}`
    );
    window.location.href = `mailto:profile@hexbox.vn?cc=graiden.gr@gmail.com&subject=${subject}&body=${body}`;
    setContactFeedback(
      'Your mail client has been opened with your inquiry pre-filled to profile@hexbox.vn.'
    );
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/80" />
        <Dialog.Content
          data-dialog-content
          data-lenis-prevent=""
          data-lenis-prevent-wheel=""
          data-lenis-prevent-touch=""
          onWheel={(event) => event.stopPropagation()}
          onTouchMove={(event) => event.stopPropagation()}
          className="fixed top-1/2 left-1/2 z-40 flex max-h-[88dvh] w-[min(94vw,42rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden overscroll-contain rounded-xl border border-[#27272a] bg-[#09090b] text-[#f4f4f5] shadow-2xl sm:max-h-[86dvh]"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#27272a] px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="min-w-0">
              <Dialog.Title className="font-display text-base font-semibold text-[#f4f4f5]">
                Vu Vo Hoang
              </Dialog.Title>
              <Dialog.Description className="text-xs text-[#a1a1aa]">
                Ask questions, request a role-focused résumé, or send a direct message.
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close dialog"
              className="shrink-0 rounded-md border border-[#27272a] p-1.5 text-[#a1a1aa] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/60 hover:text-[#f4f4f5]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Dialog.Close>
          </div>

          <Tabs.Root
            value={activeTab}
            onValueChange={(value) => onTabChange(value as DialogTabId)}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <Tabs.List className="grid shrink-0 grid-cols-3 gap-1 border-b border-[#27272a] bg-[#111113] px-4 py-2 sm:px-5 sm:py-2.5">
              {(
                [
                  { id: 'ask', label: 'Ask' },
                  { id: 'cv', label: 'Request CV' },
                  { id: 'contact', label: 'Direct Contact' }
                ] as Array<{ id: DialogTabId; label: string }>
              ).map((tab) => (
                <Tabs.Trigger
                  key={tab.id}
                  value={tab.id}
                  className={cn(
                    'min-w-0 rounded-md px-2 py-2 text-center text-[11px] leading-tight font-semibold transition-colors duration-150 ease-out sm:px-3 sm:text-xs',
                    activeTab === tab.id
                      ? 'bg-[#f4f4f5] text-[#09090b]'
                      : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
                  )}
                >
                  {tab.label}
                </Tabs.Trigger>
              ))}
            </Tabs.List>

            <Tabs.Content
              value="ask"
              className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-4 data-[state=inactive]:hidden sm:p-5"
            >
              <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
                <span className="min-w-0 font-mono-tech text-[10px] tracking-wider text-[#a1a1aa] uppercase">
                  {chatThreadId ? 'Session saved' : 'Assistant'}
                </span>
                <button
                  type="button"
                  data-new-chat-btn
                  disabled={asking}
                  onClick={handleResetChat}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#27272a] bg-[#18181b] px-2.5 py-1 font-mono-tech text-[10px] font-medium text-[#f4f4f5] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/70 disabled:opacity-50"
                >
                  <RotateCcw className="h-3 w-3 text-[#a78bfa]" aria-hidden="true" />
                  <span>New chat</span>
                </button>
              </div>

              <div className="mb-3 flex shrink-0 flex-wrap gap-1.5">
                {CONVERSATION_SUGGESTIONS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={asking}
                    onClick={() => {
                      void submitQuestion(prompt);
                    }}
                    className="max-w-full rounded-md border border-[#27272a] bg-[#18181b] px-2.5 py-1 text-left text-xs whitespace-normal break-words text-[#a1a1aa] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/70 hover:text-[#f4f4f5] disabled:opacity-50 sm:px-3"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div
                ref={chatListRef}
                tabIndex={0}
                aria-live="polite"
                data-chat-messages
                data-lenis-prevent=""
                data-lenis-prevent-wheel=""
                data-lenis-prevent-touch=""
                onWheel={() => {
                  shouldScrollToBottomRef.current = false;
                }}
                onTouchStart={() => {
                  shouldScrollToBottomRef.current = false;
                }}
                className="dark-scrollbar min-h-28 flex-1 space-y-3 overflow-y-auto overscroll-contain rounded-lg border border-[#27272a] bg-[#111113] p-3 focus:outline-none sm:min-h-40 sm:max-h-[min(23rem,46dvh)] sm:p-4"
              >
                {messages.map((message) => (
                  <div
                    key={message.id}
                    data-chat-role={message.role}
                    className={cn(
                      'rounded-lg px-3 py-2 text-sm leading-relaxed break-words sm:px-3.5 sm:py-2.5',
                      message.role === 'user'
                        ? 'ml-6 whitespace-pre-wrap border border-[#8b5cf6]/45 bg-[#8b5cf6]/12 text-[#f4f4f5] sm:ml-10'
                        : 'mr-3 border border-[#27272a] bg-[#18181b] text-[#a1a1aa] sm:mr-6'
                    )}
                  >
                    {message.role === 'assistant' ? (
                      message.text ? (
                        <MarkdownMessage content={message.text} />
                      ) : asking ? (
                        'Thinking...'
                      ) : (
                        ''
                      )
                    ) : (
                      message.text
                    )}
                  </div>
                ))}
              </div>

              <form onSubmit={handleAskSubmit} className="mt-3 flex shrink-0 min-w-0 gap-2 sm:mt-4">
                <label htmlFor="dialog-ask-input" className="sr-only">
                  Ask a question
                </label>
                <input
                  id="dialog-ask-input"
                  type="text"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Ask about systems, scale, Node.js, Golang, or AI..."
                  maxLength={1200}
                  className="min-w-0 flex-1 rounded-md border border-[#27272a] bg-[#111113] px-3 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a] sm:px-3.5"
                />
                <button
                  type="submit"
                  disabled={asking || !question.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#f4f4f5] px-3.5 py-2.5 text-xs font-semibold text-[#09090b] transition-colors duration-150 ease-out hover:bg-white disabled:opacity-50 sm:px-4"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Send
                </button>
              </form>
            </Tabs.Content>

            <Tabs.Content
              value="cv"
              data-dialog-scroll="cv"
              data-lenis-prevent=""
              data-lenis-prevent-wheel=""
              data-lenis-prevent-touch=""
              className="dark-scrollbar min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 data-[state=inactive]:hidden sm:p-5"
            >
              <p className="text-xs leading-relaxed text-[#a1a1aa]">
                Share a role description to generate and download a focused 2-page A4 PDF résumé aligned with matching production systems and architecture.
              </p>

              <form onSubmit={handleGenerateCv} className="mt-4 space-y-3.5">
                <div>
                  <label htmlFor="dialog-role-input" className="block text-xs font-medium text-[#f4f4f5]/90">
                    Role Title (Optional)
                  </label>
                  <input
                    id="dialog-role-input"
                    type="text"
                    value={targetRole}
                    onChange={(event) => setTargetRole(event.target.value)}
                    placeholder="e.g. Senior Backend Engineer (.NET / Golang / AI)"
                    className="mt-1.5 w-full rounded-md border border-[#27272a] bg-[#111113] px-3.5 py-2 text-sm text-[#f4f4f5] placeholder:text-[#71717a]"
                  />
                </div>

                <div>
                  <label htmlFor="dialog-jd-input" className="block text-xs font-medium text-[#f4f4f5]/90">
                    Role Description
                  </label>
                  <textarea
                    id="dialog-jd-input"
                    rows={5}
                    data-lenis-prevent=""
                    data-lenis-prevent-wheel=""
                    data-lenis-prevent-touch=""
                    value={jobDescription}
                    onChange={(event) => setJobDescription(event.target.value)}
                    placeholder="Paste the job description or key engineering requirements (minimum 30 characters)..."
                    className="dark-scrollbar mt-1.5 w-full overscroll-contain rounded-md border border-[#27272a] bg-[#111113] px-3.5 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={generating}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#f4f4f5] px-4 py-2.5 text-xs font-semibold text-[#09090b] transition-colors duration-150 ease-out hover:bg-white disabled:opacity-60"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {generating ? 'Generating A4 PDF...' : 'Generate & Download A4 PDF'}
                </button>
              </form>

              <div aria-live="polite" className="mt-3">
                {cvNotice && (
                  <p className="rounded-md border border-[#27272a] bg-[#18181b] px-3.5 py-2.5 text-xs text-[#a1a1aa]">
                    {cvNotice}
                  </p>
                )}

                {cvMeta && (
                  <div className="rounded-md border border-[#8b5cf6]/40 bg-[#8b5cf6]/10 p-3.5 text-xs text-[#f4f4f5]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold">
                        <CheckCircle2 className="h-4 w-4 text-[#a78bfa]" aria-hidden="true" />
                        Downloaded {cvMeta.filename} ({cvMeta.pageCount}-page A4 PDF)
                      </div>
                      <a
                        href={cvMeta.previewUrl}
                        download={cvMeta.filename}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#27272a] bg-[#111113] px-2.5 py-1 text-[11px] font-medium text-[#f4f4f5] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/70"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Download PDF Again
                      </a>
                    </div>
                    {cvMeta.matchedKeywords && (
                      <p className="mt-1.5 text-[11px] text-[#a1a1aa]">
                        Highlighted focus: {cvMeta.matchedKeywords}
                      </p>
                    )}
                    <iframe
                      src={`${cvMeta.previewUrl}#toolbar=0&navpanes=0`}
                      title="A4 CV PDF Preview"
                      className="mt-3 h-72 w-full rounded border border-[#27272a] bg-white"
                    />
                  </div>
                )}
              </div>
            </Tabs.Content>

            <Tabs.Content
              value="contact"
              data-dialog-scroll="contact"
              data-lenis-prevent=""
              data-lenis-prevent-wheel=""
              data-lenis-prevent-touch=""
              className="dark-scrollbar min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 data-[state=inactive]:hidden sm:p-5"
            >
              <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {['graiden.gr@gmail.com', 'profile@hexbox.vn'].map((email) => (
                  <button
                    key={email}
                    type="button"
                    onClick={() => {
                      void handleCopyEmail(email);
                    }}
                    className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-[#27272a] bg-[#111113] px-3 py-2 font-mono-tech text-xs text-[#f4f4f5] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/70"
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5 break-all">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-[#a78bfa]" aria-hidden="true" />
                      <span className="min-w-0 break-all">{email}</span>
                    </span>
                    {copiedEmail === email ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#a78bfa]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa]" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>

              <form onSubmit={handleContactSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="dialog-contact-name" className="block text-xs font-medium text-[#f4f4f5]/90">
                      Name
                    </label>
                    <input
                      id="dialog-contact-name"
                      type="text"
                      required
                      minLength={2}
                      value={contactName}
                      onChange={(event) => setContactName(event.target.value)}
                      placeholder="Alex Nguyen"
                      className="mt-1.5 w-full rounded-md border border-[#27272a] bg-[#111113] px-3.5 py-2 text-sm text-[#f4f4f5] placeholder:text-[#71717a]"
                    />
                  </div>
                  <div>
                    <label htmlFor="dialog-contact-email" className="block text-xs font-medium text-[#f4f4f5]/90">
                      Email
                    </label>
                    <input
                      id="dialog-contact-email"
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(event) => setContactEmail(event.target.value)}
                      placeholder="alex@company.com"
                      className="mt-1.5 w-full rounded-md border border-[#27272a] bg-[#111113] px-3.5 py-2 text-sm text-[#f4f4f5] placeholder:text-[#71717a]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="dialog-contact-company" className="block text-xs font-medium text-[#f4f4f5]/90">
                    Company (Optional)
                  </label>
                  <input
                    id="dialog-contact-company"
                    type="text"
                    value={contactCompany}
                    onChange={(event) => setContactCompany(event.target.value)}
                    placeholder="Organization or team"
                    className="mt-1.5 w-full rounded-md border border-[#27272a] bg-[#111113] px-3.5 py-2 text-sm text-[#f4f4f5] placeholder:text-[#71717a]"
                  />
                </div>

                <div>
                  <label htmlFor="dialog-contact-message" className="block text-xs font-medium text-[#f4f4f5]/90">
                    Message
                  </label>
                  <textarea
                    id="dialog-contact-message"
                    required
                    minLength={10}
                    rows={4}
                    data-lenis-prevent=""
                    data-lenis-prevent-wheel=""
                    data-lenis-prevent-touch=""
                    value={contactMessage}
                    onChange={(event) => setContactMessage(event.target.value)}
                    placeholder="Share role scope, engineering stack, or inquiry details..."
                    className="dark-scrollbar mt-1.5 w-full overscroll-contain rounded-md border border-[#27272a] bg-[#111113] px-3.5 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a]"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-md bg-[#f4f4f5] px-4 py-2.5 text-xs font-semibold text-[#09090b] transition-colors duration-150 ease-out hover:bg-white"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Compose Email
                </button>

                {contactFeedback && (
                  <p aria-live="polite" className="rounded-md border border-[#27272a] bg-[#18181b] px-3.5 py-2.5 text-xs text-[#a1a1aa]">
                    {contactFeedback}
                  </p>
                )}
              </form>
            </Tabs.Content>
          </Tabs.Root>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
