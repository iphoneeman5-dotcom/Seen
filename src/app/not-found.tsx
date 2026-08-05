import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="font-display text-8xl italic text-muted-foreground">404</span>
      <h1 className="text-2xl font-medium">This piece isn&apos;t in your closet</h1>
      <p className="max-w-sm text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist, or has been moved.
      </p>
      <Button asChild size="lg" className="mt-2">
        <Link href="/">Back home</Link>
      </Button>
    </div>
  );
}
