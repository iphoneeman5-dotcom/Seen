"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Trash2, FolderInput, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Collection } from "@/types/database";

export function BulkToolbar({
  count,
  collections,
  onClear,
  onDelete,
  onMove,
}: {
  count: number;
  collections: Collection[];
  onClear: () => void;
  onDelete: () => void;
  onMove: (collectionId: string | null) => void;
}) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-x-0 bottom-20 z-40 mx-auto flex w-fit items-center gap-2 rounded-full border border-border bg-popover px-3 py-2 shadow-lg sm:bottom-6"
        >
          <span className="px-2 text-sm font-medium">{count} selected</span>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <FolderInput className="size-4" />
                Move
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => onMove(null)}>No collection</DropdownMenuItem>
              {collections.map((c) => (
                <DropdownMenuItem key={c.id} onClick={() => onMove(c.id)}>
                  {c.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="ghost" size="sm" onClick={onDelete}>
            <Trash2 className="size-4" />
            Delete
          </Button>

          <Button variant="ghost" size="icon" onClick={onClear} aria-label="Clear selection">
            <X className="size-4" />
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
