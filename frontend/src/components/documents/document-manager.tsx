"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, RefreshCw } from "lucide-react";
import { DeleteDocumentDialog } from "@/components/documents/delete-document-dialog";
import { DocumentList } from "@/components/documents/document-list";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { UploadQueue, type UploadItem } from "@/components/documents/upload-queue";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  getIndexStatus,
  indexDocument,
  listDocuments,
  runOcr,
  uploadDocument,
  type DocumentItem,
  type DocumentList as DocumentListData,
} from "@/lib/api";
import { formatBytes } from "@/lib/format";

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function DocumentManager() {
  const [data, setData] = useState<DocumentListData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<DocumentItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [stalled, setStalled] = useState<string | null>(null);

  const refresh = useCallback(
    () =>
      listDocuments().then(
        (result) => {
          setData(result);
          setLoadError(null);
        },
        (error) => setLoadError(message(error)),
      ),
    [],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const indexing = !!data?.items.some(
    (item) => item.index?.status === "pending" || item.index?.status === "indexing",
  );

  const reading = !!data?.items.some(
    (item) => item.ocr?.status === "pending" || item.ocr?.status === "running",
  );

  // Poll only while there is indexing or OCR work to watch.
  useEffect(() => {
    if (!indexing && !reading) return;
    const timer = setInterval(() => {
      void refresh();
      getIndexStatus().then(
        (status) =>
          setStalled(
            status.model_available
              ? status.problem
              : "The embedding model is not installed. Run “python -m app.download_model” in the backend folder.",
          ),
        () => setStalled(null), // the list request reports connection problems
      );
    }, 2000);
    return () => clearInterval(timer);
  }, [indexing, reading, refresh]);

  async function retry(item: DocumentItem) {
    setNotice(null);
    try {
      await indexDocument(item.id);
    } catch (error) {
      setNotice(message(error));
    }
    await refresh();
  }

  async function readWithOcr(item: DocumentItem) {
    setNotice(null);
    try {
      await runOcr(item.id);
    } catch (error) {
      setNotice(message(error));
    }
    await refresh();
  }

  function update(key: string, changes: Partial<UploadItem>) {
    setUploads((current) =>
      current.map((item) => (item.key === key ? { ...item, ...changes } : item)),
    );
  }

  // One file at a time keeps memory use low on the server.
  async function upload(files: File[]) {
    setBusy(true);
    setNotice(null);
    const queued = files.map((file) => ({ file, key: crypto.randomUUID() }));
    setUploads(
      queued.map(({ file, key }) => ({ key, name: file.name, state: "waiting", progress: 0 })),
    );

    for (const { file, key } of queued) {
      // Early feedback only; the server enforces the limit itself.
      if (data && file.size > data.max_upload_bytes) {
        update(key, {
          state: "error",
          message: `The file is larger than the ${formatBytes(data.max_upload_bytes)} limit.`,
        });
        continue;
      }
      update(key, { state: "uploading" });
      try {
        const result = await uploadDocument(file, (progress) => update(key, { progress }));
        update(
          key,
          result.status === "ready"
            ? { state: "done", message: "Uploaded and processed." }
            : { state: "error", message: result.error_message ?? "Processing failed." },
        );
      } catch (error) {
        update(key, { state: "error", message: message(error) });
      }
      await refresh();
    }
    setBusy(false);
  }

  const limit = data ? ` Up to ${formatBytes(data.max_upload_bytes)} each.` : "";

  return (
    <>
      <UploadDropzone
        onFiles={upload}
        disabled={busy}
        hint={`PDF, TXT or Markdown.${limit} Scanned PDFs are not supported.`}
      />
      {uploads.length > 0 && <UploadQueue items={uploads} onClear={() => setUploads([])} />}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" role="status">
          {notice}
          {!notice && data && data.total > 0 &&
            (data.total > data.items.length
              ? `Showing the newest ${data.items.length} of ${data.total} documents`
              : `${data.total} ${data.total === 1 ? "document" : "documents"}`)}
        </p>
        <Button variant="outline" size="sm" onClick={() => void refresh()}>
          <RefreshCw aria-hidden />
          Refresh
        </Button>
      </div>

      {loadError && (
        <p role="alert" className="text-sm text-destructive">
          {loadError}
        </p>
      )}
      {indexing && stalled && (
        <p role="alert" className="text-sm text-destructive">
          Indexing is waiting: {stalled}
        </p>
      )}
      {!data && !loadError && (
        <p className="text-sm text-muted-foreground">Loading documents…</p>
      )}
      {data && data.items.length === 0 && (
        <Card>
          <EmptyState
            icon={FileText}
            title="No documents yet"
            description="Upload a PDF, text or Markdown file to get started."
          />
        </Card>
      )}
      {data && data.items.length > 0 && (
        <DocumentList
          items={data.items}
          onRetry={(item) => void retry(item)}
          onRunOcr={(item) => void readWithOcr(item)}
          onDelete={(item) => {
            setNotice(null);
            setPending(item);
          }}
        />
      )}
      {pending && (
        <DeleteDocumentDialog
          item={pending}
          onClose={() => setPending(null)}
          onDeleted={(item) => {
            setPending(null);
            setNotice(`Deleted “${item.original_filename}”.`);
            void refresh();
          }}
        />
      )}
    </>
  );
}
