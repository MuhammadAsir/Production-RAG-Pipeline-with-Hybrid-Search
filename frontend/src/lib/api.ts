import { API_URL } from "@/lib/config";

/** Mirrors backend/app/models/health.py. */
export interface HealthStatus {
  status: "ok";
  service: string;
  version: string;
}

/** Mirrors backend/app/models/index.py. */
export interface IndexState {
  status: "pending" | "indexing" | "completed" | "failed";
  indexed_chunks: number;
  total_chunks: number;
  error_message: string | null;
}

export interface OcrState {
  status: "offered" | "pending" | "running" | "completed" | "failed";
  damaged_pages: number;
  done_pages: number;
  error_message: string | null;
}

export interface IndexOverview {
  model_available: boolean;
  problem: string | null;
}

/** Mirrors backend/app/models/document.py. */
export interface DocumentItem {
  id: string;
  original_filename: string;
  file_type: "pdf" | "txt" | "md";
  file_size: number;
  status: "processing" | "ready" | "failed";
  uploaded_at: string;
  page_count: number | null;
  pages_without_text: number | null;
  error_message: string | null;
  index: IndexState | null;
  /** Set only for PDFs with damaged pages. */
  ocr: OcrState | null;
}

export interface DocumentList {
  items: DocumentItem[];
  total: number;
  max_upload_bytes: number;
}

/** Mirrors backend/app/models/search.py. */
export interface SearchResult {
  rank: number;
  score: number;
  similarity: number | null;
  keyword_score: number | null;
  rerank_score: number | null;
  document_id: string;
  filename: string;
  file_type: "pdf" | "txt" | "md";
  chunk_index: number;
  page_start: number | null;
  page_end: number | null;
  text: string;
}

export interface SearchResponse {
  results: SearchResult[];
  unindexed_documents: number;
  /** False means the results are in hybrid search order. */
  reranked: boolean;
}

/** Mirrors backend/app/models/chat.py. */
export interface Citation {
  number: number;
  document_id: string;
  filename: string;
  chunk_index: number;
  page_start: number | null;
  page_end: number | null;
  text: string;
}

export interface ChatResponse {
  /** False means the answer says the documents do not contain it. */
  answered: boolean;
  answer: string;
  citations: Citation[];
  unindexed_documents: number;
  /** PDF pages the question named; empty for an ordinary question. */
  pages: number[];
  notice: string | null;
}

/** A failed API call, with a message that can be shown to the user. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number = 0,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const UNREACHABLE = "Could not reach the API. Check that the backend is running.";

function toApiError(status: number, body: unknown): ApiError {
  const message = (body as { error?: { message?: string } } | null)?.error
    ?.message;
  return new ApiError(message ?? `Request failed with status ${status}.`, status);
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
      ...init,
    });
  } catch {
    throw new ApiError(UNREACHABLE);
  }
  if (!response.ok) {
    throw toApiError(response.status, await response.json().catch(() => null));
  }
  return response;
}

export async function getHealth(): Promise<HealthStatus> {
  return (await request("/api/health")).json();
}

export async function listDocuments(): Promise<DocumentList> {
  return (await request("/api/documents?limit=200")).json();
}

export async function deleteDocument(id: string): Promise<void> {
  await request(`/api/documents/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

/** Retry a failed index, or index a document again. */
export async function indexDocument(id: string): Promise<void> {
  await request(`/api/documents/${encodeURIComponent(id)}/index`, {
    method: "POST",
  });
}

/** Read the damaged pages of a PDF with OCR, in the background. */
export async function runOcr(id: string): Promise<void> {
  await request(`/api/documents/${encodeURIComponent(id)}/ocr`, {
    method: "POST",
  });
}

export async function getIndexStatus(): Promise<IndexOverview> {
  return (await request("/api/index/status")).json();
}

export async function searchDocuments(
  query: string,
  topK: number,
): Promise<SearchResponse> {
  const response = await request("/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, top_k: topK }),
    // The first search also loads the model.
    signal: AbortSignal.timeout(60000),
  });
  return response.json();
}

/** Without a document id, every document is asked. */
export async function askQuestion(
  question: string,
  documentId?: string,
): Promise<ChatResponse> {
  const response = await request("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question,
      document_ids: documentId ? [documentId] : undefined,
    }),
    // Search, then the model's reply.
    signal: AbortSignal.timeout(90000),
  });
  return response.json();
}

/** Uses XMLHttpRequest because fetch cannot report upload progress. */
export function uploadDocument(
  file: File,
  onProgress: (fraction: number) => void,
): Promise<DocumentItem> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/api/documents`);
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status === 201) resolve(xhr.response as DocumentItem);
      else reject(toApiError(xhr.status, xhr.response));
    };
    xhr.onerror = () => reject(new ApiError(UNREACHABLE));
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
}
