"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SourceSheet, type SourceRef } from "@/components/workspace/source-viewer";
import { useMediaQuery } from "@/lib/use-media-query";
import { demoApi, userApi, type DocumentItem, type WorkspaceApi } from "@/lib/api";

interface WorkspaceState {
  api: WorkspaceApi;
  documents: DocumentItem[];
  /** Documents that can be searched and asked. */
  ready: DocumentItem[];
  total: number;
  maxUploadBytes: number;
  loaded: boolean;
  error: string | null;
  reload(): Promise<void>;
  openSource(source: SourceRef): void;
  /** The cited source being shown, if any. */
  source: SourceRef | null;
  /** True when there is room to show it beside the page instead of in a drawer. */
  docked: boolean;
  closeSource(): void;
}

const WorkspaceContext = createContext<WorkspaceState | null>(null);

export function WorkspaceProvider({
  mode,
  children,
}: {
  mode: "user" | "demo";
  children: React.ReactNode;
}) {
  const api = mode === "demo" ? demoApi : userApi;
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [maxUploadBytes, setMaxUploadBytes] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<SourceRef | null>(null);
  const docked = useMediaQuery("(min-width: 1280px)");

  const reload = useCallback(
    () =>
      api.listDocuments().then(
        (result) => {
          setDocuments(result.items);
          setTotal(result.total);
          setMaxUploadBytes(result.max_upload_bytes);
          setError(null);
          setLoaded(true);
        },
        (caught) => {
          setError(caught instanceof Error ? caught.message : "Could not load documents.");
          setLoaded(true);
        },
      ),
    [api],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  // Re-check while documents are still being prepared, so the status dots turn green
  // without a refresh. Slower in the demo, whose requests are limited per visitor.
  const working = documents.some(
    (item) =>
      item.status === "processing" ||
      item.index?.status === "pending" ||
      item.index?.status === "indexing" ||
      item.ocr?.status === "pending" ||
      item.ocr?.status === "running",
  );
  useEffect(() => {
    if (!working) return;
    const timer = setInterval(() => void reload(), mode === "demo" ? 6000 : 3000);
    return () => clearInterval(timer);
  }, [working, mode, reload]);

  const value = useMemo(
    () => ({
      api,
      documents,
      ready: documents.filter((item) => item.status === "ready"),
      total,
      maxUploadBytes,
      loaded,
      error,
      reload,
      openSource: setSource,
      source,
      docked,
      closeSource: () => setSource(null),
    }),
    [api, documents, total, maxUploadBytes, loaded, error, reload, source, docked],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
      <SourceSheet api={api} source={docked ? null : source} onClose={() => setSource(null)} />
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceState {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace needs a WorkspaceProvider");
  return value;
}
