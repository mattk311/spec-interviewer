export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export type MessageLimits = {
  maxMessages: number;
  maxMessageChars: number;
  maxTranscriptChars: number;
  maxUserTurns: number;
  requireUserTail: boolean;
};

export type MessageFailure = {
  ok: false;
  status: number;
  code: string;
  message: string;
};

export function parseMessages(
  input: unknown,
  limits: MessageLimits,
): { ok: true; messages: ChatMessage[]; userTurns: number } | MessageFailure {
  if (!Array.isArray(input) || input.length === 0) {
    return {
      ok: false,
      status: 400,
      code: "empty",
      message: "Send the conversation so far, starting with what you want to specify.",
    };
  }
  if (input.length > limits.maxMessages) {
    return {
      ok: false,
      status: 400,
      code: "too_long",
      message: "This conversation is longer than the demo allows.",
    };
  }

  const messages: ChatMessage[] = [];
  let total = 0;
  for (const item of input) {
    if (!item || typeof item !== "object") {
      return failShape();
    }
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if (role !== "user" && role !== "assistant") return failShape();
    if (typeof content !== "string") return failShape();
    const trimmed = content.trim();
    if (!trimmed) {
      return {
        ok: false,
        status: 400,
        code: "bad_message",
        message: "That message was empty. Write the answer and send it again.",
      };
    }
    if (trimmed.length > limits.maxMessageChars) {
      return {
        ok: false,
        status: 400,
        code: "too_long",
        message: `Keep each message under ${limits.maxMessageChars} characters.`,
      };
    }
    total += trimmed.length;
    messages.push({ role, content: trimmed });
  }

  if (total > limits.maxTranscriptChars) {
    return {
      ok: false,
      status: 400,
      code: "too_long",
      message: "The transcript is longer than this demo can send.",
    };
  }
  if (messages[0]?.role !== "user") {
    return {
      ok: false,
      status: 400,
      code: "bad_message",
      message: "Start with what you want to specify.",
    };
  }
  for (let index = 1; index < messages.length; index += 1) {
    if (messages[index]?.role === messages[index - 1]?.role) {
      return {
        ok: false,
        status: 400,
        code: "bad_message",
        message: "The conversation should alternate between you and the interviewer.",
      };
    }
  }
  if (limits.requireUserTail && messages[messages.length - 1]?.role !== "user") {
    return {
      ok: false,
      status: 400,
      code: "bad_message",
      message: "Send your latest answer to continue.",
    };
  }

  const userTurns = messages.filter((message) => message.role === "user").length;
  if (userTurns > limits.maxUserTurns) {
    return {
      ok: false,
      status: 429,
      code: "turn_limit",
      message: `This public demo stops the interview after ${limits.maxUserTurns} answers so the bill stays predictable. You can still write the spec from what you have, or replay the worked example.`,
    };
  }

  return { ok: true, messages, userTurns };
}

function failShape(): MessageFailure {
  return {
    ok: false,
    status: 400,
    code: "bad_message",
    message: "Each message needs a role and text.",
  };
}
