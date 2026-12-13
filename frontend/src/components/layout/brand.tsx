import { Layers } from "lucide-react";

export function Brand() {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Layers className="size-4" aria-hidden />
      </span>
      <span className="text-base font-semibold tracking-tight">RAGFlow</span>
    </div>
  );
}
