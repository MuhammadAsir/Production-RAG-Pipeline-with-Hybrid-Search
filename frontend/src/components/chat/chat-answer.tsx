import type { ChatResponse, Citation } from "@/lib/api";

function location(citation: Citation): string {
  const { page_start: start, page_end: end } = citation;
  if (start === null) return `Chunk ${citation.chunk_index + 1}`;
  return end === null || end === start ? `Page ${start}` : `Pages ${start}–${end}`;
}

export function ChatAnswer({ response }: { response: ChatResponse }) {
  const waiting = response.unindexed_documents;

  return (
    <div className="flex flex-col gap-2">
      {/* Plain text: the answer comes from a model reading untrusted documents. */}
      <p dir="auto" className="text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">
        {response.answer}
      </p>
      {response.pages.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Read from PDF {response.pages.length === 1 ? "page" : "pages"}{" "}
          {response.pages.join(", ")}.
        </p>
      )}
      {response.notice && (
        <p dir="auto" role="note" className="text-xs text-muted-foreground">
          {response.notice}
        </p>
      )}
      {response.citations.length > 0 && (
        <ul className="flex flex-col gap-1" aria-label="Sources">
          {response.citations.map((citation) => (
            <li key={citation.number}>
              <details className="rounded-lg border px-3 py-2">
                <summary className="cursor-pointer text-xs text-muted-foreground wrap-anywhere">
                  [{citation.number}] {citation.filename} · {location(citation)}
                </summary>
                <p
                  dir="auto"
                  className="mt-2 text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere"
                >
                  {citation.text}
                </p>
              </details>
            </li>
          ))}
        </ul>
      )}
      {waiting > 0 && (
        <p className="text-xs text-muted-foreground">
          {waiting === 1 ? "1 document is" : `${waiting} documents are`} not searchable
          yet, so was not read. See the Documents page.
        </p>
      )}
    </div>
  );
}
