"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, MessageSquare, SendHorizontal, Sparkles } from "lucide-react";
import { ChatAnswer } from "@/components/chat/chat-answer";
import { GENERIC_QUESTIONS, Suggestions } from "@/components/chat/suggestions";
import { EmptyState } from "@/components/layout/empty-state";
import { ScopePicker } from "@/components/workspace/scope-picker";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { Button } from "@/components/ui/button";
import type { ChatResponse, DemoQuestion } from "@/lib/api";

interface Turn {
  id: string;
  question: string;
  response?: ChatResponse;
  error?: string;
}

const STAGES = ["Searching passages…", "Reading the best matches…", "Writing the answer…"];

function Thinking() {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 2500);
    return () => clearInterval(timer);
  }, []);
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
      <span className="flex gap-0.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="typing-dot size-1.5 rounded-full bg-primary" style={{ animationDelay: `${i * 0.18}s` }} />
        ))}
      </span>
      {STAGES[stage]}
    </p>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      variant="ghost"
      size="xs"
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
    >
      {done ? <Check aria-hidden /> : <Copy aria-hidden />}
      {done ? "Copied" : "Copy"}
    </Button>
  );
}

export function ChatPanel({ suggest }: { suggest?: (filenames: string[]) => DemoQuestion[] }) {
  const { api, ready, loaded } = useWorkspace();
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [asking, setAsking] = useState(false);
  const [scope, setScope] = useState<string[]>([]);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    end.current?.scrollIntoView({ behavior: quiet ? "auto" : "smooth", block: "end" });
  }, [turns]);

  // A deleted document drops out of the selection.
  const chosen = scope.filter((id) => ready.some((d) => d.id === id));

  async function ask(text: string) {
    const asked = text.trim();
    if (!asked || asking) return;
    const id = crypto.randomUUID();
    setAsking(true);
    setQuestion("");
    setTurns((previous) => [...previous, { id, question: asked }]);
    let outcome: Partial<Turn>;
    try {
      outcome = { response: await api.ask(asked, chosen) };
    } catch (caught) {
      outcome = { error: caught instanceof Error ? caught.message : "Chat failed." };
      setQuestion((typed) => typed || asked); // ready to send again
    }
    setTurns((previous) => previous.map((t) => (t.id === id ? { ...t, ...outcome } : t)));
    setAsking(false);
  }

  const noDocuments = loaded && ready.length === 0;
  const names = chosen.flatMap((id) => ready.find((d) => d.id === id)?.original_filename ?? []);
  const custom = suggest?.(names) ?? [];
  const items = custom.length ? custom : GENERIC_QUESTIONS;

  return (
    <div className="flex min-h-[60dvh] flex-1 flex-col gap-3">
      <ScopePicker selected={chosen} onChange={setScope} />
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto rounded-2xl border bg-card/40 p-4" aria-live="polite">
        {turns.length === 0 ? (
          <div className="m-auto flex flex-col items-center gap-5">
            <EmptyState
              icon={noDocuments ? MessageSquare : Sparkles}
              title={noDocuments ? "Add a document to start" : "Ask your documents"}
              description={noDocuments ? "Upload a PDF, text or Markdown file first." : "Answers come only from the documents, with page citations."}
            />
            {!noDocuments && <Suggestions items={items} onPick={(text) => void ask(text)} />}
          </div>
        ) : (
          turns.map((turn) => (
            <div key={turn.id} className="flex flex-col gap-3">
              <p dir="auto" className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground wrap-anywhere">
                {turn.question}
              </p>
              <div className="max-w-full rounded-2xl rounded-bl-md border bg-card p-4">
                {turn.response ? (
                  <>
                    <ChatAnswer response={turn.response} />
                    <div className="mt-2 flex justify-end"><CopyButton text={turn.response.answer} /></div>
                  </>
                ) : turn.error ? (
                  <p role="alert" className="text-sm text-destructive">{turn.error}</p>
                ) : (
                  <Thinking />
                )}
              </div>
            </div>
          ))
        )}
        <div ref={end} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void ask(question);
        }}
        className="flex items-end gap-2 rounded-2xl border bg-card p-2 focus-within:ring-3 focus-within:ring-ring/40"
      >
        <textarea
          dir="auto"
          rows={1}
          value={question}
          maxLength={2000}
          disabled={noDocuments}
          placeholder="Ask a question about your documents"
          aria-label="Question"
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void ask(question);
            }
          }}
          className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted-foreground"
        />
        <Button type="submit" size="icon-lg" disabled={asking || !question.trim() || noDocuments} aria-label="Send">
          <SendHorizontal aria-hidden />
        </Button>
      </form>
    </div>
  );
}
