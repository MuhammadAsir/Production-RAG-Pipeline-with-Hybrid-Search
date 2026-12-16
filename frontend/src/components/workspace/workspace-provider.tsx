"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SourceViewer, type SourceRef } from "@/components/workspace/source-viewer";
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
    }),
    [api, documents, total, maxUploadBytes, loaded, error, reload],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
      <SourceViewer api={api} source={source} onClose={() => setSource(null)} />
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceState {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace needs a WorkspaceProvider");
  return value;
}
