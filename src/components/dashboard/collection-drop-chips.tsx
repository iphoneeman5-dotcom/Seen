"use client";

import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Collection } from "@/types/database";

export function CollectionDropChips({
  collections,
  active,
  onDrop,
}: {
  collections: Collection[];
  active: boolean;
  onDrop: (collectionId: string | null) => void;
}) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="mb-4 flex flex-wrap gap-2 overflow-hidden"
        >
          {collections.map((c) => (
            <div
              key={c.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                onDrop(c.id);
              }}
              className={cn(
                "rounded-full border-2 border-dashed border-border px-4 py-1.5 text-sm text-muted-foreground transition-colors",
                "hover:border-foreground hover:text-foreground"
              )}
            >
              Drop in {c.name}
            </div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
