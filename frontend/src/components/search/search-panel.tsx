"use client";

import { useState } from "react";
import { Search, SearchX } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { SearchResults } from "@/components/search/search-results";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { searchDocuments, type SearchResponse } from "@/lib/api";

const LIMITS = [5, 10, 20];

export function SearchPanel() {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(LIMITS[0]);
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!query.trim() || searching) return;
    setSearching(true);
    setError(null);
    try {
      setResponse(await searchDocuments(query.trim(), limit));
    } catch (caught) {
      setResponse(null);
      setError(caught instanceof Error ? caught.message : "Search failed.");
    }
    setSearching(false);
  }

  const waiting = response?.unindexed_documents ?? 0;

  return (
    <>
      <form onSubmit={submit} role="search" className="flex flex-col gap-2 sm:flex-row">
        <Input
          aria-label="Search query"
          placeholder="Ask in বাংলা or English…"
          className="h-9 flex-1"
          value={query}
          maxLength={1000}
          dir="auto"
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="flex gap-2">
          <select
            aria-label="Number of results"
            className="h-9 rounded-lg border border-input bg-background px-2 text-sm"
            value={limit}
            onChange={(event) => setLimit(Number(event.target.value))}
          >
            {LIMITS.map((value) => (
              <option key={value} value={value}>
                {value} results
              </option>
            ))}
          </select>
          <Button type="submit" size="lg" disabled={searching || !query.trim()}>
            <Search aria-hidden />
            {searching ? "Searching…" : "Search"}
          </Button>
        </div>
      </form>
      <p className="text-xs text-muted-foreground">
        Results combine matching by meaning and by exact words, then a second model
        reorders them. Scores are not percentages of correctness: compare them only
        within one search. Bangla typed in English letters works poorly.
      </p>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {waiting > 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          {waiting === 1 ? "1 document is" : `${waiting} documents are`} not searchable
          yet. See the Documents page.
        </p>
      )}
      {response && response.results.length === 0 && (
        <Card>
          <EmptyState
            icon={SearchX}
            title="No results"
            description="Upload documents and wait until they show as Searchable."
          />
        </Card>
      )}
      {response && response.results.length > 0 && !response.reranked && (
        <p role="status" className="text-sm text-muted-foreground">
          Reranking is off or unavailable, so results are in hybrid search order.
        </p>
      )}
      {response && response.results.length > 0 && (
        <SearchResults results={response.results} />
      )}
    </>
  );
}
