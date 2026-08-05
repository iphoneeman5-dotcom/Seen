import { Skeleton } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <div>
      <Skeleton className="mb-6 h-8 w-48" />
      <div className="columns-2 gap-4 sm:columns-3 lg:columns-4">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton
            key={i}
            className="mb-4 w-full break-inside-avoid"
            style={{ height: `${180 + (i % 3) * 60}px` }}
          />
        ))}
      </div>
    </div>
  );
}
