import Link from "next/link";

export function LandingFooter() {
  return (
    <footer className="border-t border-border px-6 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
        <Link href="/" className="font-display text-xl italic">
          Seen
        </Link>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Seen. One closet. Every device.
        </p>
        <div className="flex gap-6 text-xs text-muted-foreground">
          <Link href="/terms" className="hover:text-foreground">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}
