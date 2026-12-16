"use client";

import { Fragment } from "react";
import { Info, ScanText } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { ChatResponse, Citation } from "@/lib/api";
import { fileTypeOf, pageLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const MARKER = /\[(\d+(?:\s*,\s*\d+)*)\]/g;

/** Answer text with [1] markers turned into buttons that open the cited page. */
function withMarkers(text: string, open: (n: number) => void, known: Set<number>) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(MARKER)) {
    const at = match.index ?? 0;
    parts.push(text.slice(last, at));
    const numbers = match[1].split(",").map((n) => Number(n.trim()));
    parts.push(
      <span key={at} className="whitespace-nowrap">
        {numbers.map((n) =>
          known.has(n) ? (
            <button
              key={n}
              type="button"
              onClick={() => open(n)}
              aria-label={`Open source ${n}`}
              className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-accent px-1 align-baseline text-[11px] font-semibold text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              {n}
            </button>
          ) : (
            <Fragment key={n}>[{n}]</Fragment>
          ),
        )}
      </span>,
    );
    last = at + match[0].length;
  }
  parts.push(text.slice(last));
  return parts;
}

export function ChatAnswer({ response }: { response: ChatResponse }) {
  const { documents, openSource } = useWorkspace();
  const byNumber = new Map(response.citations.map((c) => [c.number, c]));
  const waiting = response.unindexed_documents;

  function open(citation: Citation) {
    openSource({
      documentId: citation.document_id,
      filename: citation.filename,
      fileType: fileTypeOf(citation.filename),
      page: citation.page_start,
      passage: citation.text,
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {!response.answered && (
        <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-medium text-warning">
          <Info className="size-3.5" aria-hidden /> Not found in the documents
        </p>
      )}
      {/* Plain text: the answer comes from a model reading untrusted documents. */}
      <p dir="auto" className="text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">
        {withMarkers(response.answer, (n) => open(byNumber.get(n)!), new Set(byNumber.keys()))}
      </p>
      {response.pages.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Read from PDF {response.pages.length === 1 ? "page" : "pages"} {response.pages.join(", ")}.
        </p>
      )}
      {response.notice && (
        <p dir="auto" role="note" className="text-xs text-muted-foreground">{response.notice}</p>
      )}
      {response.citations.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2" aria-label="Sources">
          {response.citations.map((citation) => {
            const ocr = documents.find((d) => d.id === citation.document_id)?.ocr?.status === "completed";
            return (
              <li key={citation.number}>
                <button
                  type="button"
                  onClick={() => open(citation)}
                  className="group flex h-full w-full flex-col gap-1.5 rounded-xl border bg-background/60 p-3 text-left transition-colors hover:border-primary/60 hover:bg-accent/40"
                >
                  <span className="flex items-center gap-2 text-xs">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-accent font-semibold text-accent-foreground">
                      {citation.number}
                    </span>
                    <span className="truncate font-medium" title={citation.filename}>{citation.filename}</span>
                    <span className="ml-auto shrink-0 rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
                      {pageLabel(citation.page_start, citation.page_end, citation.chunk_index)}
                    </span>
                  </span>
                  <span dir="auto" className="line-clamp-3 text-xs leading-relaxed text-muted-foreground wrap-anywhere">
                    {citation.text}
                  </span>
                  {ocr && (
                    <span className={cn("inline-flex items-center gap-1 text-[11px] text-warning")} title="This text was read by OCR and may contain mistakes.">
                      <ScanText className="size-3" aria-hidden /> Read by OCR, may contain errors
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {waiting > 0 && (
        <p className="text-xs text-muted-foreground">
          {waiting === 1 ? "1 document is" : `${waiting} documents are`} not searchable yet, so{" "}
          {waiting === 1 ? "it was" : "they were"} not read.
        </p>
      )}
    </div>
  );
}
