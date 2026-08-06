"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { completeOnboardingWithSizes } from "@/lib/actions/size-profile";
import {
  useSizeProfileEditor,
  CategoryPicker,
  CategoryForms,
  BrandOverrides,
  buildPayload,
} from "@/components/onboarding/size-profile-editor";

export function OnboardingFlow({ firstName }: { firstName: string }) {
  const [step, setStep] = useState<"welcome" | "sizes">("welcome");
  const [username, setUsername] = useState("");
  const [isPending, startTransition] = useTransition();
  const editor = useSizeProfileEditor();

  function finish() {
    startTransition(async () => {
      const payload = buildPayload(editor.selected, editor.categoryState, editor.brandRows);
      await completeOnboardingWithSizes({ username: username || null, ...payload });
      // completeOnboardingWithSizes redirects server-side on success.
    });
  }

  function skipEverything() {
    startTransition(async () => {
      await completeOnboardingWithSizes({ username: username || null, sizeProfiles: [], brandSizes: [] });
    });
  }

  if (step === "welcome") {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-sm">
        <p className="mb-2 text-center text-xs tracking-widest text-muted-foreground uppercase">Step 1 of 2</p>
        <h1 className="mb-2 text-center font-display text-3xl italic">Welcome, {firstName}</h1>
        <p className="mb-10 text-center text-sm text-muted-foreground">
          Let&apos;s set up your closet. Everything here is optional and editable later.
        </p>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. mia.wears"
              autoComplete="off"
            />
          </div>

          <Button type="button" size="lg" className="mt-2 w-full" onClick={() => setStep("sizes")}>
            Continue
          </Button>
          <button
            type="button"
            onClick={skipEverything}
            disabled={isPending}
            className="text-center text-xs text-muted-foreground underline underline-offset-2"
          >
            Skip setup — I&apos;ll do this later
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-xl">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="mb-1 text-xs tracking-widest text-muted-foreground uppercase">Step 2 of 2</p>
          <h1 className="font-display text-3xl italic">Your sizes</h1>
        </div>
        <button
          type="button"
          onClick={skipEverything}
          disabled={isPending}
          className="text-xs text-muted-foreground underline underline-offset-2"
        >
          Skip for now
        </button>
      </div>

      <p className="mb-6 text-sm text-muted-foreground">
        Pick anything you&apos;d like Seen to remember your size for. This powers Smart Size Matching — it never
        guarantees fit, but it&apos;ll flag when something looks off for you.
      </p>

      <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="flex flex-col gap-5">
        <motion.div variants={fadeUp}>
          <CategoryPicker selected={editor.selected} onToggle={editor.toggleCategory} />
        </motion.div>

        <CategoryForms selected={editor.selected} categoryState={editor.categoryState} onUpdate={editor.updateCategory} />

        {editor.selected.length > 0 && (
          <motion.div variants={fadeUp}>
            <BrandOverrides
              rows={editor.brandRows}
              onAdd={editor.addBrandRow}
              onUpdate={editor.updateBrandRow}
              onRemove={editor.removeBrandRow}
            />
          </motion.div>
        )}

        <motion.div variants={fadeUp} className="mt-2 flex gap-3">
          <Button type="button" variant="outline" onClick={() => setStep("welcome")} disabled={isPending}>
            Back
          </Button>
          <Button type="button" size="lg" className="flex-1" onClick={finish} disabled={isPending}>
            {isPending ? "Saving…" : "Enter my closet"}
          </Button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
