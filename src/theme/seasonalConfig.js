import { ChristmasEffect } from "./ChristmasDecorations";

// Set to null to disable the seasonal effect.
// effect is a React component. Use ISO timestamps with explicit UTC offsets.
export const seasonalConfig = {
  enabled: true,
  effect: ChristmasEffect,
  placements: ["event-detail", "venue-detail"],
  startsAt: "2026-12-24T00:00:00+05:30",
  endsAt: "2026-12-27T00:00:00+05:30",
};

const timestampWithOffset = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

export function getSeasonalWindow(config, placement) {
  if (
    config?.enabled !== true ||
    !config.effect ||
    !config.placements?.includes(placement) ||
    !timestampWithOffset.test(config.startsAt) ||
    !timestampWithOffset.test(config.endsAt)
  ) {
    return null;
  }

  const start = Date.parse(config.startsAt);
  const end = Date.parse(config.endsAt);
  return start < end ? { start, end } : null;
}
