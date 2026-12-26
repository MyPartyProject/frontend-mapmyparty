import { useLocation } from "react-router-dom";
import { useOrganizerCompact } from "@/hooks/useOrganizerCompact";
import { organizerMobilePage } from "@/utils/organizerMobile";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartSkeleton, DashboardSkeleton, EventCardSkeleton, EventDetailSkeleton,
  FormSkeleton, ProfileSkeleton, SectionSkeleton, TableSkeleton,
} from "./LoadingStates";

function Overview({ compact }) {
  return (
    <>
      <DashboardSkeleton compact={compact} />
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <Skeleton className="mb-2 h-3 w-20" />
        <Skeleton className="h-6 w-44" />
        <Skeleton className="mt-2 h-3 w-2/3 max-w-72" />
        <ChartSkeleton compact={compact} />
      </div>
      {!compact && <TableSkeleton className="rounded-2xl border border-border bg-card" />}
    </>
  );
}

function PageBody({ path, compact }) {
  if (compact && organizerMobilePage(path) === "desktop" && !/\/venue(s|-reservations)$/.test(path)) {
    return <SectionSkeleton rows={2} />;
  }
  if (path.endsWith("/dashboard")) return <Overview compact={compact} />;
  if (path.endsWith("/profile")) return <ProfileSkeleton />;
  if (path.endsWith("/analytics")) return <ChartSkeleton />;
  if (/\/(create-event|onboarding)$/.test(path)) return <FormSkeleton />;
  if (/\/(live|reception|payouts)\/[^/]+$/.test(path)) return <SectionSkeleton rows={5} />;
  if (!compact && /\/(live|myevents|reception|venues|select-event-type)$/.test(path)) return <EventCardSkeleton />;
  return <TableSkeleton />;
}

// Both gates render the same anonymous layout without mounting protected pages.
export default function OrganizerPageSkeleton() {
  const { pathname } = useLocation();
  const compact = useOrganizerCompact();
  const path = pathname.toLowerCase().replace(/\/+$/, "");
  const standalone = /\/(support|create-event|onboarding|select-event-type|reception\/[^/]+|events\/[^/]+\/analytics)$/.test(path);
  if (path.endsWith("/preview")) return <EventDetailSkeleton />;

  return (
    <div className="organizer-dashboard-theme organizer-workspace dashboard-theme flex h-[100dvh] overflow-hidden bg-background text-foreground">
      {!compact && !standalone && (
        <div aria-hidden="true" className="flex w-[240px] shrink-0 flex-col gap-1 border-r border-sidebar-border bg-sidebar px-5 py-5">
          <Skeleton className="mb-5 h-7 w-36" />
          {["w-24", "w-20", "w-28", "w-20", "w-32", "w-24", "w-28", "w-20", "w-28", "w-24"].map((width, i) => (
            <div key={i} className="flex h-10 items-center gap-3">
              <Skeleton className="size-5" />
              <Skeleton className={`h-3 ${width}`} />
            </div>
          ))}
          <Skeleton className="mt-auto h-12 rounded-xl" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        {compact && (
          <div className="flex h-16 items-center justify-between border-b border-border bg-card px-4">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="size-9 rounded-full" />
          </div>
        )}
        <div className={compact ? "mx-auto max-w-2xl space-y-4 p-4" : "mx-auto max-w-[1280px] space-y-5 px-6 py-6 lg:px-8"}>
          <div aria-hidden="true" className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="space-y-2">
              {!compact && <Skeleton className="h-3 w-32" />}
              <Skeleton className="h-7 w-40" />
              {!compact && <Skeleton className="h-3 w-72 max-w-full" />}
            </div>
            {!compact && (
              <div className="flex gap-2.5">
                <Skeleton className="h-10 w-20 rounded-full" />
                <Skeleton className="h-10 w-32 rounded-full" />
                <Skeleton className="h-10 w-36 rounded-full" />
              </div>
            )}
          </div>
          {compact && !path.includes("/venue") && <Skeleton className="h-24 rounded-xl" />}
          <PageBody path={path} compact={compact} />
        </div>
      </div>
      {compact && <Skeleton className="fixed inset-x-0 bottom-0 h-16 rounded-none bg-card" />}
    </div>
  );
}
