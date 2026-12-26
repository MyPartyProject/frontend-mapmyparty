import { Loader2 } from "lucide-react";
import { InlineSkeleton } from "@/components/loading/LoadingStates";

const LoadingOverlay = ({ message, show = false }) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-background rounded-lg shadow-2xl p-8 flex flex-col items-center gap-4 min-w-[300px]">
        {message ? (
          <>
            <Loader2 className="h-16 w-16 animate-spin motion-reduce:animate-none text-primary light:text-accent-foreground" />
            <p role="status" className="text-lg font-semibold text-foreground">{message}</p>
          </>
        ) : <InlineSkeleton className="h-5 w-44" />}
      </div>
    </div>
  );
};

export default LoadingOverlay;






