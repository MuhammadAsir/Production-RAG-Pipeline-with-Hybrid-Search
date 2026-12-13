import type { Metadata } from "next";
import { MessageSquare, SendHorizontal } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage() {
  return (
    <>
      <PageHeader
        title="Chat"
        description="Ask questions about your documents."
      />
      <Card className="flex-1 justify-between">
        <div className="my-auto">
          <EmptyState
            icon={MessageSquare}
            title="Chat is not available yet"
            description="Answers with citations will appear here once retrieval and generation are built."
          />
        </div>
        <div className="flex gap-2 px-4">
          <Input
            aria-label="Question"
            placeholder="Ask a question…"
            className="h-9"
            disabled
          />
          <Button size="icon-lg" aria-label="Send" disabled>
            <SendHorizontal aria-hidden />
          </Button>
        </div>
      </Card>
    </>
  );
}
