import { useEffect, useState } from "react";
import { getSeasonalWindow, seasonalConfig } from "./seasonalConfig";

const CHECK_INTERVAL_MS = 60_000;

function ScheduledEffect({ effect: Effect, start, end }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const remaining = end - now;
    if (remaining <= 0) return;

    const nextBoundary = now < start ? start - now : remaining;
    const timeout = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(nextBoundary, CHECK_INTERVAL_MS),
    );
    return () => window.clearTimeout(timeout);
  }, [start, end, now]);

  if (now < start || now >= end) return null;

  return (
    <div aria-hidden="true" inert="" className="pointer-events-none fixed inset-0 overflow-hidden">
      <Effect />
    </div>
  );
}

export default function SeasonalEffect({ placement }) {
  const schedule = getSeasonalWindow(seasonalConfig, placement);
  if (!schedule) return null;

  return <ScheduledEffect effect={seasonalConfig.effect} {...schedule} />;
}
