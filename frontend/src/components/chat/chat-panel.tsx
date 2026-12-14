"use client";

import { useState } from "react";
import { MessageSquare, SendHorizontal } from "lucide-react";
import { ChatAnswer } from "@/components/chat/chat-answer";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { askQuestion, type ChatResponse } from "@/lib/api";

interface Turn {
  question: string;
  response?: ChatResponse;
  error?: string;
}

export function ChatPanel() {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [asking, setAsking] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const asked = question.trim();
    if (!asked || asking) return;
    setAsking(true);
    setQuestion("");
    setTurns((previous) => [...previous, { question: asked }]);
    let outcome: Turn;
    try {
      outcome = { question: asked, response: await askQuestion(asked) };
    } catch (caught) {
      const error = caught instanceof Error ? caught.message : "Chat failed.";
      outcome = { question: asked, error };
      setQuestion((typed) => typed || asked); // ready to send again
    }
    setTurns((previous) => [...previous.slice(0, -1), outcome]);
    setAsking(false);
  }

  return (
    <Card className="flex-1 justify-between gap-4">
      {turns.length === 0 ? (
        <div className="my-auto">
          <EmptyState
            icon={MessageSquare}
            title="Ask your documents"
            description="Answers are written only from your uploaded documents, with the passages they cite."
          />
        </div>
      ) : (
        <ol className="flex flex-col gap-6 px-4" aria-label="Conversation">
          {turns.map((turn, index) => (
            <li key={index} className="flex flex-col gap-2">
              <p
                dir="auto"
                className="self-end rounded-lg bg-muted px-3 py-2 text-sm wrap-anywhere"
              >
                {turn.question}
              </p>
              {turn.response && <ChatAnswer response={turn.response} />}
              {turn.error && (
                <p role="alert" className="text-sm text-destructive">
                  {turn.error}
                </p>
              )}
              {!turn.response && !turn.error && (
                <p role="status" className="text-sm text-muted-foreground">
                  Reading your documents…
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-col gap-2 px-4">
        <form onSubmit={submit} className="flex gap-2">
          <Input
            aria-label="Question"
            placeholder="Ask in বাংলা or English…"
            className="h-9 flex-1"
            value={question}
            maxLength={1000}
            dir="auto"
            onChange={(event) => setQuestion(event.target.value)}
          />
          <Button
            type="submit"
            size="icon-lg"
            aria-label="Send"
            disabled={asking || !question.trim()}
          >
            <SendHorizontal aria-hidden />
          </Button>
        </form>
        <p className="text-xs text-muted-foreground">
          Each question is answered on its own, and sends the best matching
          passages from your documents to Groq. Check important answers against
          the cited passages.
        </p>
      </div>
    </Card>
  );
}
