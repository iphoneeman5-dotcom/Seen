"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { Sparkles, Wand2, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { generateOutfitFromCloset, createOutfitManually } from "@/lib/actions/outfits";
import { cn } from "@/lib/utils";
import type { Item } from "@/types/database";

const PROMPT_SUGGESTIONS = ["Date night", "Airport travel day", "Weekend brunch", "Old money, minimal"];

export function CreateOutfitDialog({ closetItems }: { closetItems: Item[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"ai" | "manual">("ai");
  const [prompt, setPrompt] = useState("");
  const [name, setName] = useState("");
  const [occasion, setOccasion] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reset() {
    setPrompt("");
    setName("");
    setOccasion("");
    setSelected(new Set());
    setNotice(null);
  }

  function toggleItem(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleGenerate() {
    setNotice(null);
    startTransition(async () => {
      const result = await generateOutfitFromCloset(prompt);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      if (!result.outfitId) {
        setNotice(result.reasoning || "Seen couldn't find a good match in your closet for that.");
        return;
      }
      toast.success("Outfit created.");
      setOpen(false);
      reset();
      router.push(`/outfits/${result.outfitId}`);
    });
  }

  function handleCreateManual() {
    startTransition(async () => {
      const result = await createOutfitManually(name, occasion || null, Array.from(selected));
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Outfit created.");
      setOpen(false);
      reset();
      router.push(`/outfits/${result.outfitId}`);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          setOpen(next);
          if (!next) reset();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <Wand2 className="size-4" />
          New outfit
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create an outfit</DialogTitle>
          <DialogDescription>Let Seen style one from your closet, or build one yourself.</DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as "ai" | "manual")}>
          <TabsList className="w-full">
            <TabsTrigger value="ai" className="flex-1 gap-1.5">
              <Sparkles className="size-3.5" />
              Ask AI
            </TabsTrigger>
            <TabsTrigger value="manual" className="flex-1">
              Build manually
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ai" className="flex flex-col gap-3">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the vibe or occasion — “date night”, “rainy commute”, “old money minimal”…"
              rows={3}
            />
            <div className="flex flex-wrap gap-1.5">
              {PROMPT_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setPrompt(s)}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
            {notice && <p className="rounded-xl bg-secondary/60 p-3 text-xs text-muted-foreground">{notice}</p>}
            <p className="text-xs text-muted-foreground">
              Seen only styles from items already in your closet — never anything you don&apos;t own.
            </p>
          </TabsContent>

          <TabsContent value="manual" className="flex flex-col gap-3">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Outfit name" />
            <Input
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              placeholder="Occasion (optional)"
            />
            {closetItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Save a few items to your closet first.
              </p>
            ) : (
              <div className="grid max-h-64 grid-cols-4 gap-2 overflow-y-auto rounded-xl border border-border p-2">
                {closetItems.map((item) => {
                  const isSelected = selected.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className={cn(
                        "relative aspect-square overflow-hidden rounded-lg ring-2 ring-transparent transition-all",
                        isSelected && "ring-brand"
                      )}
                    >
                      <Image src={item.image_url} alt={item.title ?? ""} fill className="object-cover" sizes="80px" />
                      <div
                        aria-hidden
                        className={cn(
                          "absolute top-1 left-1 flex size-4.5 items-center justify-center rounded-md border shadow-xs",
                          isSelected ? "border-brand bg-brand text-brand-foreground" : "border-white bg-white/80"
                        )}
                      >
                        {isSelected && <Check className="size-3" strokeWidth={3} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-xs text-muted-foreground">{selected.size} selected</p>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancel
          </Button>
          {tab === "ai" ? (
            <Button onClick={handleGenerate} disabled={isPending} className="gap-1.5">
              <Sparkles className="size-4" />
              {isPending ? "Styling…" : "Generate outfit"}
            </Button>
          ) : (
            <Button onClick={handleCreateManual} disabled={isPending || selected.size === 0}>
              {isPending ? "Creating…" : "Create outfit"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
