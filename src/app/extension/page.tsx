import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Puzzle, Download, KeyRound, MousePointerClick } from "lucide-react";

export const metadata: Metadata = { title: "Chrome Extension" };

const STEPS = [
  {
    icon: Download,
    title: "Download the extension",
    description: "Grab the Seen extension folder and load it into Chrome as an unpacked extension.",
  },
  {
    icon: KeyRound,
    title: "Connect your account",
    description: "Generate a token from Settings → Chrome extension in the app, then paste it into the extension's options page.",
  },
  {
    icon: MousePointerClick,
    title: "Save from any page",
    description:
      "A small \"Save to Seen\" button appears right on the page — or click the extension icon. Turn on Smart Auto Save later if you want Seen to save confident matches on its own.",
  },
];

export default function ExtensionPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24">
      <Link href="/" className="mb-10 block font-display text-2xl italic">
        Seen
      </Link>
      <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-secondary">
        <Puzzle className="size-5" strokeWidth={1.5} />
      </div>
      <h1 className="mb-3 text-2xl font-medium">Get the Seen Chrome extension</h1>
      <p className="mb-10 text-muted-foreground">
        Save clothing from any site in one click, straight into your closet.
      </p>

      <div className="mb-12 flex flex-col gap-8">
        {STEPS.map((step, i) => (
          <div key={step.title} className="flex gap-4">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-medium">
              {i + 1}
            </div>
            <div>
              <h3 className="mb-1 font-medium">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.description}</p>
            </div>
          </div>
        ))}
      </div>

      <Button asChild size="lg">
        <Link href="/settings#extension">Generate my extension token</Link>
      </Button>
    </div>
  );
}
