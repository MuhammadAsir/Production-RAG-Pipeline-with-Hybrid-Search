import { FileText } from "lucide-react";

/** A static picture of an answer with its sources, as the chat shows it. */
export function CitationExample() {
  return (
    <div className="grid gap-3 md:grid-cols-5">
      <div className="space-y-3 rounded-2xl border bg-card/60 p-4 md:col-span-3">
        <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground">
          What does RRF add up for each passage?
        </p>
        <p className="text-sm leading-relaxed">
          For each passage, it adds 1 / (k + rank) over every list that contains it, with k commonly 60
          <span className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-accent px-1 text-[11px] font-semibold text-accent-foreground">1</span>.
          A passage found by both methods rises to the top
          <span className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-accent px-1 text-[11px] font-semibold text-accent-foreground">1</span>.
        </p>
      </div>
      <div className="rounded-2xl border border-primary/40 bg-accent/30 p-4 md:col-span-2">
        <p className="flex items-center gap-2 text-xs">
          <span className="flex size-5 items-center justify-center rounded-md bg-accent font-semibold text-accent-foreground">1</span>
          <FileText className="size-3.5 text-muted-foreground" aria-hidden />
          <span className="truncate font-medium">hybrid-retrieval-primer.pdf</span>
          <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-muted-foreground">Page 3</span>
        </p>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          …add up <mark className="rounded bg-primary/25 px-0.5 text-foreground">1 / (k + rank)</mark> over every list that contains it.
          The constant k is commonly set to <mark className="rounded bg-primary/25 px-0.5 text-foreground">60</mark>…
        </p>
      </div>
    </div>
  );
}
