import type { DemoQuestion } from "@/lib/api";

const KIND: Record<DemoQuestion["kind"], string> = {
  fact: "Fact",
  multi: "Multi-passage",
  page: "Page",
  table: "Table",
  bengali: "বাংলা",
  absent: "Not in document",
};

export const GENERIC_QUESTIONS: DemoQuestion[] = [
  { text: "Summarize the key points of these documents.", kind: "multi", expect: "" },
  { text: "What does page 1 say?", kind: "page", expect: "" },
  { text: "Which topics do these documents cover?", kind: "multi", expect: "" },
];

export function Suggestions({
  items,
  onPick,
}: {
  items: DemoQuestion[];
  onPick: (text: string) => void;
}) {
  return (
    <ul className="flex flex-wrap justify-center gap-2" aria-label="Example questions">
      {items.map((item) => (
        <li key={item.text}>
          <button
            type="button"
            onClick={() => onPick(item.text)}
            className="flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1.5 text-left text-xs transition-colors hover:border-primary/60 hover:bg-accent/40"
          >
            <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{KIND[item.kind]}</span>
            <span dir="auto">{item.text}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
