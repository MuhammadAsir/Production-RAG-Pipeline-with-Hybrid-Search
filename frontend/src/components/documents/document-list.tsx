import { FileCode, FileText, Trash2 } from "lucide-react";
import { IndexProgress } from "@/components/documents/index-progress";
import { OcrStatus } from "@/components/documents/ocr-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DocumentItem } from "@/lib/api";
import { formatBytes, formatDate } from "@/lib/format";

const STATUS = {
  ready: { label: "Ready", variant: "default" },
  processing: { label: "Processing", variant: "secondary" },
  failed: { label: "Failed", variant: "destructive" },
} as const;

function details(item: DocumentItem): string {
  const parts = [item.file_type.toUpperCase(), formatBytes(item.file_size)];
  if (item.page_count !== null) {
    parts.push(`${item.page_count} ${item.page_count === 1 ? "page" : "pages"}`);
  }
  parts.push(formatDate(item.uploaded_at));
  return parts.join(" · ");
}

export function DocumentList({
  items,
  onDelete,
  onRetry,
  onRunOcr,
}: {
  items: DocumentItem[];
  onDelete: (item: DocumentItem) => void;
  onRetry: (item: DocumentItem) => void;
  onRunOcr: (item: DocumentItem) => void;
}) {
  return (
    <Card className="py-0">
      <ul className="divide-y" aria-label="Documents">
        {items.map((item) => {
          const Icon = item.file_type === "md" ? FileCode : FileText;
          const status = STATUS[item.status];
          return (
            <li key={item.id} className="flex items-start gap-3 px-4 py-3">
              <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate font-medium" title={item.original_filename}>
                  {item.original_filename}
                </p>
                <p className="text-xs text-muted-foreground">{details(item)}</p>
                {item.error_message && (
                  <p className="text-xs text-destructive">{item.error_message}</p>
                )}
                {item.status === "ready" && !!item.pages_without_text && (
                  <p className="text-xs text-muted-foreground">
                    No text found on {item.pages_without_text} of {item.page_count} pages.
                  </p>
                )}
                {item.index && <IndexProgress item={item} onRetry={onRetry} />}
                <OcrStatus item={item} onRun={onRunOcr} />
              </div>
              <Badge variant={status.variant}>{status.label}</Badge>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete ${item.original_filename}`}
                disabled={item.status === "processing"}
                onClick={() => onDelete(item)}
              >
                <Trash2 aria-hidden />
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
