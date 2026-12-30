"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { trimAskHistory } from "@/lib/ask/input";
import { useState } from "react";
import { Button, chipClass } from "@/components/hub/Button";
import { Notice } from "@/components/hub/Notice";
import { AskMarkdown } from "@/components/ask/AskMarkdown";
import { ASK_MAX_INPUT_CHARS, ASK_TOOL_LABELS } from "@/lib/ask/config";

function toolLabel(type: string): string {
  const name = type.startsWith("tool-") ? type.slice(5) : type;
  return ASK_TOOL_LABELS[name] ?? name.replaceAll("_", " ");
}

const EXAMPLES = [
  "How windy is Mount Washington?",
  "Where in the Adirondacks is it warmest this weekend?",
  "How much snow is on the ground in Stowe?",
  "Is the Ausable River high right now?",
];

type ToolLike = { type: string; state?: string };

function isToolPart(part: { type: string }): part is ToolLike {
  return part.type.startsWith("tool-") && "state" in part;
}

/** One row for every lookup in an answer: "Checking 4 sources" while working, then what was checked. */
function ToolSummary({
  parts,
  working,
}: {
  parts: ToolLike[];
  working: boolean;
}) {
  const count = parts.length;
  const noun = count === 1 ? "source" : "sources";
  const pending =
    working &&
    parts.some(
      (part) =>
        part.state !== "output-available" && part.state !== "output-error",
    );
  const labels = [...new Set(parts.map((part) => toolLabel(part.type)))];
  return (
    <p
      className={`text-meta text-ink-2 ${pending ? "ask-working" : ""}`}
      aria-live="polite"
    >
      {pending ? "Checking " : "Checked "}
      <span key={count} className="ask-count">
        {count}
      </span>{" "}
      {noun}
      {pending ? "…" : ` · ${labels.join(", ")}`}
    </p>
  );
}

function askErrorText(message: string): string {
  try {
    const parsed = JSON.parse(message) as { error?: unknown };
    if (parsed && typeof parsed.error === "string" && parsed.error.trim())
      return parsed.error;
  } catch {
    // The transport already put a plain sentence in the error message.
  }
  return message || "Ask Bannquet could not answer. Try again.";
}

export function AskChat({ enabled }: { enabled: boolean }) {
  const [input, setInput] = useState("");
  // Show the example question until the field is first clicked, then just "Search".
  const [touched, setTouched] = useState(false);
  const { messages, sendMessage, status, error, stop } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/ask",
      // Send only the recent words of the chat, not earlier tool data, so long chats stay small.
      prepareSendMessagesRequest: ({ messages: history }) => ({
        body: { messages: trimAskHistory(history) },
      }),
    }),
  });
  const busy = status === "submitted" || status === "streaming";

  if (!enabled) {
    return (
      <Notice title="Ask is off">
        Ask Bannquet is turned off on this site right now. Mountain, weather,
        snow, river, fishing, and webcam pages still work.
      </Notice>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        {messages.length === 0 ? (
          <>
            <Notice>
              Ask about a mountain, forecast, snow, river, fishing spot, or
              webcam. Answers use Bannquet data and name the sources.
            </Notice>
            <ul aria-label="Example questions" className="flex flex-wrap gap-2">
              {EXAMPLES.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    disabled={busy}
                    className={chipClass(false, "min-h-10 text-left")}
                    onClick={() => void sendMessage({ text: question })}
                  >
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {messages.map((message, messageIndex) => {
          const toolParts = message.parts.filter(isToolPart);
          const firstToolIndex = message.parts.findIndex(isToolPart);
          const working = busy && messageIndex === messages.length - 1;
          return (
            <article
              key={message.id}
              className={`panel px-3.5 py-3 ${message.role === "user" ? "bg-surface-cream" : ""}`}
            >
              <p className="mb-1 font-heading text-tag font-bold uppercase tracking-wide text-ink-2">
                {message.role === "user" ? "You" : "Bannquet"}
              </p>
              <div className="flex flex-col gap-2 text-body text-ink">
                {message.parts.map((part, index) => {
                  if (part.type === "text") {
                    return message.role === "assistant" ? (
                      <AskMarkdown
                        key={`${message.id}-text-${index}`}
                        text={part.text}
                      />
                    ) : (
                      <p
                        key={`${message.id}-text-${index}`}
                        className="whitespace-pre-wrap"
                      >
                        {part.text}
                      </p>
                    );
                  }
                  if (isToolPart(part)) {
                    return index === firstToolIndex ? (
                      <ToolSummary
                        key={`${message.id}-tools`}
                        parts={toolParts}
                        working={working}
                      />
                    ) : null;
                  }
                  return null;
                })}
              </div>
            </article>
          );
        })}
      </div>

      {error ? (
        <Notice tone="error" title="Ask failed">
          {askErrorText(error.message)}
        </Notice>
      ) : null}

      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          const text = input.trim();
          if (!text || busy) return;
          void sendMessage({ text });
          setInput("");
        }}
      >
        <label className="sr-only" htmlFor="ask-input">
          Question
        </label>
        <input
          id="ask-input"
          value={input}
          maxLength={ASK_MAX_INPUT_CHARS}
          onChange={(event) => setInput(event.target.value)}
          disabled={busy}
          onFocus={() => setTouched(true)}
          placeholder={touched ? 'Search' : 'How windy is Mount Washington?'}
          className="min-w-0 flex-1"
        />
        {busy ? (
          <Button type="button" kind="gray" onClick={() => stop()}>
            Stop
          </Button>
        ) : (
          <Button type="submit" kind="yellow" disabled={!input.trim()}>
            Ask
          </Button>
        )}
      </form>
    </div>
  );
}
