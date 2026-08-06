"use client";

import Link from "next/link";
import { Shirt, Puzzle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUploadDialog } from "@/components/app/upload-dialog-context";

export function DashboardEmptyState() {
  const openUpload = useUploadDialog();

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-32 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-secondary">
        <Shirt className="size-6 text-muted-foreground" strokeWidth={1.25} />
      </div>
      <div>
        <p className="text-sm font-medium">Your closet is empty</p>
        <p className="mt-1 max-w-xs text-sm text-muted-foreground">
          Save your first item from a photo, or install the extension to save from anywhere you shop.
        </p>
      </div>
      <div className="mt-1 flex gap-2">
        <Button onClick={openUpload}>Save an item</Button>
        <Button variant="outline" asChild>
          <Link href="/extension" className="gap-1.5">
            <Puzzle className="size-4" />
            Get the extension
          </Link>
        </Button>
      </div>
    </div>
  );
}
