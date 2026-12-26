import logo from "@/assets/android-chrome-192x192.png";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function MMPLogoLoader() {
  return (
    <div role="status" className="grid min-h-[100dvh] place-items-center bg-background">
      <span className="sr-only">Verifying session</span>
      <div className="mmp-mark relative grid size-24 place-items-center" aria-hidden="true">
        <img src={logo} alt="" width="80" height="80" className="relative size-20 rounded-2xl shadow-lg" />
      </div>
    </div>
  );
}

function Region({ label, className, children }) {
  return (
    <div role="status" className={cn("w-full min-w-0", className)}>
      <span className="sr-only">Loading {label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

export function InlineSkeleton({ className }) {
  return (
    <span role="status" className="inline-flex max-w-full align-middle">
      <span className="sr-only">Loading</span>
      <span aria-hidden="true" className={cn("mmp-shimmer relative h-4 w-20 overflow-hidden rounded-md bg-foreground/10", className)} />
    </span>
  );
}

function Lines() {
  return (
    <div className="min-w-0 flex-1 space-y-2">
      <Skeleton className="h-4 w-3/4 max-w-64" />
      <Skeleton className="h-3 w-1/2 max-w-44" />
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 3, className }) {
  return (
    <Region label="results" className={className}>
      <div className="divide-y divide-border/60">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Skeleton className="size-10 shrink-0 rounded-lg" />
            <Lines />
            {Array.from({ length: columns - 1 }, (_, j) => (
              <Skeleton key={j} className={cn("h-4 w-1/6 max-w-28 rounded-full", j > 0 && "hidden sm:block")} />
            ))}
          </div>
        ))}
      </div>
    </Region>
  );
}

export function SectionSkeleton({ rows = 3, className }) {
  return (
    <Region label="details" className={className}>
      <div className="space-y-5 rounded-xl border border-border bg-card p-4">
        <Skeleton className="h-5 w-2/5" />
        {Array.from({ length: rows }, (_, i) => <Lines key={i} />)}
      </div>
    </Region>
  );
}

export function FormSkeleton({ fields = 6, className }) {
  return (
    <Region label="form" className={className}>
      <div className="grid gap-5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><Lines /></div>
        {Array.from({ length: fields }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-11 rounded-xl" />
          </div>
        ))}
        <Skeleton className="h-10 w-32 rounded-full" />
      </div>
    </Region>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 py-5">
      <div className="flex items-center gap-4">
        <Skeleton className="size-20 rounded-full" />
        <Lines />
      </div>
      <FormSkeleton />
      <SectionSkeleton rows={2} />
    </div>
  );
}

export function EventCardSkeleton({ count = 6, className }) {
  return (
    <Region label="cards">
      <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
            <Skeleton className="aspect-video rounded-none" />
            <div className="space-y-4 p-4">
              <Lines />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </Region>
  );
}

export function EventDetailSkeleton() {
  return (
    <div className="mx-auto min-h-[85dvh] max-w-6xl space-y-6 px-4 py-6">
      <Skeleton className="h-9 w-36" />
      <Skeleton className="aspect-[16/9] max-h-96 rounded-2xl" />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <SectionSkeleton rows={4} />
        <SectionSkeleton rows={2} />
      </div>
    </div>
  );
}

export function CheckoutSkeleton({ confirmation = false }) {
  return (
    <div className={cn("mx-auto min-h-screen space-y-6 px-4 py-10", confirmation ? "max-w-xl" : "max-w-6xl")}>
      <Skeleton className={confirmation ? "mx-auto size-16 rounded-full" : "h-8 w-48"} />
      <div className={cn("grid gap-6", !confirmation && "lg:grid-cols-[3fr_2fr]")}>
        {confirmation ? <SectionSkeleton /> : <FormSkeleton fields={4} />}
        <SectionSkeleton rows={4} />
      </div>
    </div>
  );
}

export function DashboardSkeleton({ compact = false, count = compact ? 3 : 6 }) {
  return (
    <Region label="metrics">
      <div className={cn(
        "grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3",
        count === 4 && "grid-cols-2 md:grid-cols-4 lg:grid-cols-4",
        compact && "gap-3 min-[360px]:grid-cols-2",
      )}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className={cn("space-y-2 rounded-[14px] border border-border bg-card p-4", compact && i === 2 && "min-[360px]:col-span-2")}>
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-2/5" />
              {!compact && <Skeleton className="size-7 rounded-full" />}
            </div>
            <Skeleton className="h-7 w-1/2" />
            <Skeleton className="h-3.5 w-1/3" />
          </div>
        ))}
      </div>
    </Region>
  );
}

export function ChartSkeleton({ compact = false }) {
  return (
    <Region label="analytics" className="mt-4">
      <div className={cn("grid gap-4", !compact && "lg:grid-cols-2")}>
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="col-span-2 h-36" />
        </div>
        <div className="space-y-5 py-2">
          <Lines />
          {[80, 52, 68, 42, 60].map(width => (
            <Skeleton key={width} style={{ width: width + "%" }} className="h-3 rounded-full" />
          ))}
        </div>
      </div>
    </Region>
  );
}
