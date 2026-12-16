"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AlertCircle, Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { FileType, WorkspaceApi } from "@/lib/api";

const PdfViewer = dynamic(() => import("@/components/pdf/pdf-viewer"), {
  ssr: false,
  loading: () => <Spinner />,
});

export interface SourceRef {
  documentId: string;
  filename: string;
  fileType: FileType;
  /** 1-based page to open; null for text files. */
  page: number | null;
  /** The cited passage, shown beside the page and highlighted in text files. */
  passage: string | null;
}

function Spinner() {
  return (
    <div className="flex flex-1 items-center justify-center" role="status">
      <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Loading" />
    </div>
  );
}

function TextFile({ data, passage }: { data: ArrayBuffer; passage: string | null }) {
  const text = new TextDecoder().decode(data);
  const needle = passage?.trim().slice(0, 60) ?? "";
  const at = needle ? text.indexOf(needle) : -1;
  const mark = useRef<HTMLElement>(null);
  useEffect(() => mark.current?.scrollIntoView({ block: "center" }), [at]);
  const end = at >= 0 ? at + (passage?.trim().length ?? 0) : -1;
  return (
    <pre dir="auto" className="min-h-0 flex-1 overflow-auto rounded-lg border bg-card p-3 text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere">
      {at < 0 ? text : (
        <>
          {text.slice(0, at)}
          <mark ref={mark} className="rounded bg-primary/25 text-foreground">{text.slice(at, end)}</mark>
          {text.slice(end)}
        </>
      )}
    </pre>
  );
}

export function SourceViewer({
  api,
  source,
  onClose,
}: {
  api: WorkspaceApi;
  source: SourceRef | null;
  onClose: () => void;
}) {
  const [state, setState] = useState<{ key: string; data?: ArrayBuffer; error?: string }>({ key: "" });
  const [fallback, setFallback] = useState(false);
  const key = source ? source.documentId : "";

  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    api.fetchFile(source.documentId).then(
      (data) => !cancelled && setState({ key, data }),
      (error) => !cancelled && setState({ key, error: error instanceof Error ? error.message : "Could not load the file." }),
    );
    return () => {
      cancelled = true;
    };
  }, [api, source, key]);

  const failed = useCallback(() => setFallback(true), []);
  const loaded = state.key === key ? state : null;

  return (
    <Sheet open={!!source} onOpenChange={(open) => { if (!open) { onClose(); setFallback(false); } }}>
      <SheetContent side="right" className="w-full gap-3 p-4 data-[side=right]:sm:max-w-xl">
        <SheetHeader className="p-0 pr-8">
          <SheetTitle className="truncate" title={source?.filename}>{source?.filename ?? "Source"}</SheetTitle>
          <SheetDescription>{source?.page ? `Cited on page ${source.page}` : "Cited passage"}</SheetDescription>
        </SheetHeader>
        {source?.passage && (
          <blockquote dir="auto" className="max-h-32 shrink-0 overflow-auto rounded-lg border-l-2 border-primary bg-accent/50 px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere">
            {source.passage}
          </blockquote>
        )}
        {!loaded && <Spinner />}
        {loaded?.error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="size-4" aria-hidden /> {loaded.error}
          </p>
        )}
        {loaded?.data && source?.fileType === "pdf" && !fallback && (
          <PdfViewer data={loaded.data} initialPage={source.page ?? 1} onFailed={failed} />
        )}
        {loaded?.data && source?.fileType === "pdf" && fallback && (
          <p className="text-sm text-muted-foreground">The page preview could not be drawn in this browser. The cited passage is shown above.</p>
        )}
        {loaded?.data && source?.fileType !== "pdf" && <TextFile data={loaded.data} passage={source?.passage ?? null} />}
      </SheetContent>
    </Sheet>
  );
}
