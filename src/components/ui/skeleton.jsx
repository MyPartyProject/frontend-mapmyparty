import { cn } from "@/lib/utils";
import "@/components/loading/loading.css";

function Skeleton({ className, ...props }) {
  return <div aria-hidden="true" className={cn("mmp-shimmer relative overflow-hidden rounded-md bg-foreground/10", className)} {...props} />;
}

export { Skeleton };
