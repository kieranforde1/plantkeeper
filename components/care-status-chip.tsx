import type { CareStatusType } from '@/lib/care-utils';

interface CareStatusChipProps {
  type: 'Watering' | 'Feeding' | 'Repotting';
  status: CareStatusType;
  daysUntil: number | null;
}

const STATUS_CONFIG: Record<CareStatusType, { dot: string; label: string; color: string }> = {
  overdue: { dot: '🔴', label: 'Overdue', color: 'var(--color-overdue)' },
  'due-soon': { dot: '🟡', label: 'Soon', color: 'var(--color-due-soon)' },
  good: { dot: '🟢', label: 'Good', color: 'var(--color-good)' },
  'not-set': { dot: '⚫', label: 'Not set', color: 'var(--color-muted-text)' },
  snoozed: { dot: '⏸', label: 'Paused', color: 'var(--color-muted-text)' },
};

export function CareStatusChip({ type, status, daysUntil }: CareStatusChipProps) {
  const config = STATUS_CONFIG[status];
  const ariaLabel = buildAriaLabel(type, status, daysUntil);

  return (
    <span
      className="inline-flex items-center gap-1 text-base px-3 py-1.5 rounded-full font-medium"
      style={{ background: `${config.color}20`, color: config.color }}
      aria-label={ariaLabel}
    >
      <span aria-hidden>{config.dot}</span>
      <span>{type === 'Watering' ? '💧' : type === 'Feeding' ? '🌱' : '🪴'} {config.label}</span>
    </span>
  );
}

function buildAriaLabel(type: string, status: CareStatusType, days: number | null): string {
  if (status === 'not-set') return `${type}: not scheduled`;
  if (status === 'snoozed') return `${type}: paused`;
  if (status === 'overdue' && days !== null) return `${type}: overdue by ${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''}`;
  if (status === 'due-soon' && days !== null) return `${type}: due in ${days} day${days !== 1 ? 's' : ''}`;
  if (status === 'good' && days !== null) return `${type}: due in ${days} days`;
  return `${type}: ${status}`;
}
