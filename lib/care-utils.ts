import type { Settings } from '@/types/supabase';

const WINTER_MONTHS = [10, 11, 0, 1]; // Nov, Dec, Jan, Feb (0-indexed)

export function isWinterActive(settings: Pick<Settings, 'winter_mode'>): boolean {
  const month = new Date().getMonth();
  return settings.winter_mode || WINTER_MONTHS.includes(month);
}

export function isSnoozeActive(settings: Pick<Settings, 'snooze_until'>): boolean {
  if (!settings.snooze_until) return false;
  return new Date(settings.snooze_until) >= new Date(new Date().toDateString());
}

export function daysUntil(
  lastAt: string | null,
  frequencyDays: number | null,
  settings: Pick<Settings, 'winter_mode' | 'snooze_until'>
): number | null {
  if (!frequencyDays) return null;

  const effectiveFrequency = isWinterActive(settings)
    ? Math.ceil(frequencyDays * 1.3)
    : frequencyDays;

  // Never done: due today. How long it has been is unknown, so don't call it overdue.
  if (!lastAt) return 0;

  const last = new Date(lastAt);
  const nextDue = new Date(last.getTime() + effectiveFrequency * 24 * 60 * 60 * 1000);
  const now = new Date();
  const diffMs = nextDue.getTime() - now.getTime();
  return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
}

export type CareStatusType = 'overdue' | 'due-soon' | 'good' | 'not-set' | 'snoozed';

export function careStatus(
  days: number | null,
  settings: Pick<Settings, 'snooze_until'>
): CareStatusType {
  if (isSnoozeActive(settings)) return 'snoozed';
  if (days === null) return 'not-set';
  if (days < 0) return 'overdue';
  if (days <= 2) return 'due-soon';
  return 'good';
}
