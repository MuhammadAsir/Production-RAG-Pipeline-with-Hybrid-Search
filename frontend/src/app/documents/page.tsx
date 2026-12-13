import type { Metadata } from "next";
import { FileText, Upload } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Documents" };

export default function DocumentsPage() {
  return (
    <>
      <PageHeader
        title="Documents"
        description="Your document library."
        action={
          <Button size="lg" disabled>
            <Upload aria-hidden />
            Upload
          </Button>
        }
      />
      <Card>
        <EmptyState
          icon={FileText}
          title="No documents yet"
          description="Uploading and processing documents arrives in a later phase."
        />
      </Card>
    </>
  );
}
