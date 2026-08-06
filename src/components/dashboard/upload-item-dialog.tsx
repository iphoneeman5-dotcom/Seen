"use client";

import { useCallback, useState, useTransition } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createItemFromUpload } from "@/lib/actions/items";
import { showSaveConfirmation, showDuplicateNotice } from "@/components/dashboard/save-confirmation-toast";
import { cn } from "@/lib/utils";
import type { Collection } from "@/types/database";

export function UploadItemDialog({
  open,
  onOpenChange,
  collections,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collections: Collection[];
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [collectionId, setCollectionId] = useState<string>("none");
  const [title, setTitle] = useState("");
  const [isPending, startTransition] = useTransition();

  const onDrop = useCallback((accepted: File[]) => {
    const f = accepted[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    maxFiles: 1,
    multiple: false,
  });

  function reset() {
    setFile(null);
    setPreview(null);
    setTitle("");
    setCollectionId("none");
  }

  function handleSave() {
    if (!file) return;
    const formData = new FormData();
    formData.set("file", file);
    formData.set("source", "upload");
    if (title) formData.set("title", title);
    if (collectionId !== "none") formData.set("collectionId", collectionId);

    startTransition(async () => {
      const result = await createItemFromUpload(formData);
      if (result.error || !result.item) {
        toast.error(result.error ?? "Couldn't save item.");
        return;
      }
      if (result.isDuplicate) {
        showDuplicateNotice(result.item);
      } else {
        showSaveConfirmation(result.item);
      }
      reset();
      onOpenChange(false);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next);
          if (!next) reset();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save an item</DialogTitle>
          <DialogDescription>
            Drop an image, screenshot, or photo. Seen detects the rest automatically.
          </DialogDescription>
        </DialogHeader>

        {!preview ? (
          <div
            {...getRootProps()}
            className={cn(
              "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border py-16 text-center transition-colors cursor-pointer",
              isDragActive && "border-foreground bg-secondary/50"
            )}
          >
            <input {...getInputProps()} />
            <UploadCloud className="size-8 text-muted-foreground" strokeWidth={1.25} />
            <p className="text-sm font-medium">Drag an image here, or click to browse</p>
            <p className="text-xs text-muted-foreground">PNG, JPG, or WEBP — up to 20MB</p>
          </div>
        ) : (
          <div className="relative">
            <button
              onClick={() => {
                if (!isPending) {
                  setFile(null);
                  setPreview(null);
                }
              }}
              className="absolute top-3 right-3 z-10 rounded-full bg-background/80 p-1.5 shadow-sm backdrop-blur"
              aria-label="Remove image"
            >
              <X className="size-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Preview" className="max-h-72 w-full rounded-2xl object-cover" />
          </div>
        )}

        {preview && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="item-title">Title (optional)</Label>
              <Input
                id="item-title"
                placeholder="Seen will suggest one"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Collection</Label>
              <Select value={collectionId} onValueChange={setCollectionId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No collection</SelectItem>
                  {collections.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!file || isPending}>
            {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            {isPending ? "Saving…" : "Save to closet"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
