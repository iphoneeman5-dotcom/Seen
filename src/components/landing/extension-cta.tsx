import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Puzzle } from "lucide-react";

export function ExtensionCta() {
  return (
    <section id="extension" className="mx-auto max-w-3xl px-6 py-24 text-center">
      <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl bg-secondary">
        <Puzzle className="size-6" strokeWidth={1.5} />
      </div>
      <h2 className="mb-4 text-balance font-display text-4xl italic">
        Save without leaving the page
      </h2>
      <p className="mx-auto mb-8 max-w-lg text-muted-foreground">
        The Seen Chrome extension captures any product page — image, title, price,
        and store — with a single click, straight into your closet.
      </p>
      <Button asChild size="lg">
        <Link href="/extension">Get the extension</Link>
      </Button>
    </section>
  );
}
