import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24">
      <Link href="/" className="mb-10 block font-display text-2xl italic">
        Seen
      </Link>
      <h1 className="mb-6 text-2xl font-medium">Terms of Service</h1>
      <div className="flex flex-col gap-4 text-sm leading-relaxed text-muted-foreground">
        <p>Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
        <p>
          Seen is a personal wardrobe-inspiration tool. By creating an account you agree to use
          Seen only to save and organize content you have the right to save for personal,
          non-commercial reference — for example, screenshots and links to clothing you&apos;re
          considering buying or referencing for style inspiration.
        </p>
        <p>
          You&apos;re responsible for the content you save. Seen doesn&apos;t claim ownership over
          images or links you add to your closet, and images remain associated with their
          original source URL where available.
        </p>
        <p>
          We may update these terms as the product evolves; continued use after an update means
          you accept the revised terms. If you have questions, reach out through the app.
        </p>
      </div>
    </div>
  );
}
