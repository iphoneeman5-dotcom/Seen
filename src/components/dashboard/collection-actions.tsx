"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteCollection, renameCollection } from "@/lib/actions/collections";
import type { Collection } from "@/types/database";

export function CollectionActions({ collection }: { collection: Collection }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Collection options">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => {
            const name = prompt("Rename collection", collection.name);
            if (name && name.trim()) {
              startTransition(async () => {
                await renameCollection(collection.id, name);
                router.refresh();
              });
            }
          }}
        >
          <Pencil className="size-4" />
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            if (confirm(`Delete "${collection.name}"? Items stay in your closet.`)) {
              startTransition(async () => {
                await deleteCollection(collection.id);
                toast.success("Collection deleted.");
                router.push("/collections");
              });
            }
          }}
        >
          <Trash2 className="size-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
