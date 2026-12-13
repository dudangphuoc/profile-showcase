export type CopilotChatResult =
  | {
      ok: true;
      answer: string;
      threadId?: string;
    }
  | {
      ok: false;
      code: string;
      message: string;
    };
