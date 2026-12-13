"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getHealth, type HealthStatus } from "@/lib/api";
import { API_URL } from "@/lib/config";

type State =
  | { kind: "checking" }
  | { kind: "online"; health: HealthStatus }
  | { kind: "offline" };

const BADGE = {
  checking: { label: "Checking", variant: "secondary" },
  online: { label: "Online", variant: "default" },
  offline: { label: "Offline", variant: "destructive" },
} as const;

export function BackendStatus() {
  const [state, setState] = useState<State>({ kind: "checking" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getHealth()
      .then((health) => {
        if (!cancelled) setState({ kind: "online", health });
      })
      .catch(() => {
        if (!cancelled) setState({ kind: "offline" });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function retry() {
    setState({ kind: "checking" });
    setAttempt((n) => n + 1);
  }

  const badge = BADGE[state.kind];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Backend status</CardTitle>
        <CardDescription className="break-all">{API_URL}</CardDescription>
        <CardAction>
          <Badge variant={badge.variant} role="status">
            {badge.label}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {state.kind === "online" &&
            `${state.health.service} v${state.health.version}`}
          {state.kind === "offline" &&
            "Cannot reach the API. Start the backend, then retry."}
          {state.kind === "checking" && "Contacting the API…"}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={retry}
          disabled={state.kind === "checking"}
        >
          <RefreshCw aria-hidden />
          Retry
        </Button>
      </CardContent>
    </Card>
  );
}
