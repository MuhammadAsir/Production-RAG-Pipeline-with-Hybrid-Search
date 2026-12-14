import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BackendStatus } from "@/components/dashboard/backend-status";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NAV_ITEMS } from "@/lib/navigation";

const SUMMARIES: Record<string, string> = {
  "/documents": "Upload and manage the documents you want to query.",
  "/search": "Find passages by meaning, in Bangla or English.",
  "/chat": "Ask questions and get answers with source citations.",
};

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your document intelligence workspace."
      />
      <BackendStatus />
      <div className="grid gap-4 sm:grid-cols-2">
        {NAV_ITEMS.filter((item) => item.href in SUMMARIES).map(
          ({ label, href, icon: Icon }) => (
            <Link key={href} href={href} className="group rounded-xl">
              <Card className="h-full transition-colors group-hover:bg-muted/50">
                <CardHeader>
                  <Icon className="mb-2 size-5 text-primary" aria-hidden />
                  <CardTitle>{label}</CardTitle>
                  <CardDescription>{SUMMARIES[href]}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center gap-1 text-sm font-medium text-primary">
                  Open <ArrowRight className="size-4" aria-hidden />
                </CardContent>
              </Card>
            </Link>
          ),
        )}
      </div>
    </>
  );
}
