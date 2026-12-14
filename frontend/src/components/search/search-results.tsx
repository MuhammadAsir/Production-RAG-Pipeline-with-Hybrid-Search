import { Card } from "@/components/ui/card";
import type { SearchResult } from "@/lib/api";

function location(result: SearchResult): string {
  const { page_start: start, page_end: end } = result;
  if (start === null) return `Chunk ${result.chunk_index + 1}`;
  return end === null || end === start ? `Page ${start}` : `Pages ${start}–${end}`;
}

function matched({ similarity, keyword_score, rerank_score }: SearchResult): string {
  const parts = [];
  if (rerank_score !== null) parts.push(`Reranker ${rerank_score.toFixed(2)}`);
  if (similarity !== null) parts.push(`Similarity ${similarity.toFixed(3)}`);
  if (keyword_score !== null) parts.push("Keyword match");
  return parts.join(" · ");
}

export function SearchResults({ results }: { results: SearchResult[] }) {
  return (
    <ol className="flex flex-col gap-3" aria-label="Search results">
      {results.map((result) => (
        <li key={`${result.document_id}-${result.chunk_index}`}>
          <Card className="gap-2 px-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 className="min-w-0 font-medium wrap-anywhere">{result.filename}</h2>
              <p className="text-xs text-muted-foreground">
                {location(result)} · {matched(result)}
              </p>
            </div>
            {/* Rendered as plain text: document content is untrusted. */}
            <p dir="auto" className="text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">
              {result.text}
            </p>
          </Card>
        </li>
      ))}
    </ol>
  );
}
