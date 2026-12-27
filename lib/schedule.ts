export const MAX_SCHEDULE_DAYS = 365;

/** Reads a "days" field. Empty means no schedule (null); anything but a whole number from 1 to 365 is undefined. */
export function parseScheduleDays(value: string): number | null | undefined {
  const text = value.trim();
  if (!text) return null;
  const days = Number(text);
  return Number.isInteger(days) && days >= 1 && days <= MAX_SCHEDULE_DAYS ? days : undefined;
}
