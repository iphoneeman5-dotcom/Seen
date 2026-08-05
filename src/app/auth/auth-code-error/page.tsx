import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AuthCodeErrorPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-4xl">Something went wrong</h1>
      <p className="max-w-sm text-muted-foreground">
        We couldn&apos;t complete that sign-in. The link may have expired — try again.
      </p>
      <Button asChild size="lg" className="mt-2">
        <Link href="/login">Back to login</Link>
      </Button>
    </div>
  );
}
