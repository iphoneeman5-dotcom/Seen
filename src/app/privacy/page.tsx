import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24">
      <Link href="/" className="mb-10 block font-display text-2xl italic">
        Seen
      </Link>
      <h1 className="mb-6 text-2xl font-medium">Privacy Policy</h1>
      <div className="flex flex-col gap-4 text-sm leading-relaxed text-muted-foreground">
        <p>Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
        <p>
          Your closet is private by default. Every item, collection, and search you make is
          scoped to your account with row-level security — no one else can read it, and Seen
          never sells your data.
        </p>
        <p>
          We store the account details you sign in with (via Google or Apple), the images and
          metadata you save, and AI-generated tags used to power search. Images you upload are
          processed by an AI model to detect brand, category, color, and similar attributes;
          that processing happens solely to enrich your own closet.
        </p>
        <p>
          You can delete any item, collection, or your entire account at any time from Settings.
          Deleting your account removes your saved images and metadata from our storage.
        </p>
      </div>
    </div>
  );
}
