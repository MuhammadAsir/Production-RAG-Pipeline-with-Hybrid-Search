import { Button } from "@/components/ui/button";
import type { DocumentItem } from "@/lib/api";

/** Optional OCR for a PDF whose Bengali text could not be read as stored. */
export function OcrStatus({
  item,
  onRun,
}: {
  item: DocumentItem;
  onRun: (item: DocumentItem) => void;
}) {
  const ocr = item.ocr;
  if (!ocr) return null;
  const { status, damaged_pages: total, done_pages: done, error_message } = ocr;
  const pages = `${total} ${total === 1 ? "page" : "pages"}`;

  if (status === "offered" || status === "failed") {
    const failed = status === "failed";
    return (
      <div
        className={`flex flex-wrap items-center gap-2 text-xs ${failed ? "text-destructive" : "text-muted-foreground"}`}
      >
        <span>
          {failed
            ? (error_message ?? "OCR failed.")
            : `Bengali text looks damaged on ${pages}.`}
        </span>
        <Button
          variant="outline"
          size="xs"
          aria-label={`Run OCR on ${item.original_filename}`}
          onClick={() => onRun(item)}
        >
          {failed ? "Retry OCR" : "Run OCR"}
        </Button>
      </div>
    );
  }

  return (
    <p className="text-xs text-muted-foreground">
      {status === "pending" && `Waiting to run OCR on ${pages}`}
      {status === "running" && `OCR: ${done} of ${pages}`}
      {status === "completed" && `OCR applied to ${pages}`}
    </p>
  );
}
