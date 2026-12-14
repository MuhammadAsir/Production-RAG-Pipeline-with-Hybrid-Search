import type { Metadata } from "next";
import { ChatPanel } from "@/components/chat/chat-panel";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage() {
  return (
    <>
      <PageHeader
        title="Chat"
        description="Ask questions about your documents."
      />
      <ChatPanel />
    </>
  );
}
