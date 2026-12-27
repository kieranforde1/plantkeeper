'use client';
import { MAX_SCHEDULE_DAYS, parseScheduleDays } from '@/lib/schedule';

interface ScheduleFieldsProps {
  idPrefix: string;
  waterDays: string;
  feedDays: string;
  onWaterDaysChange: (value: string) => void;
  onFeedDaysChange: (value: string) => void;
}

export function ScheduleFields({ idPrefix, waterDays, feedDays, onWaterDaysChange, onFeedDaysChange }: ScheduleFieldsProps) {
  const invalid = parseScheduleDays(waterDays) === undefined || parseScheduleDays(feedDays) === undefined;
  const fields = [
    { id: `${idPrefix}-water-days`, label: 'Water every (days)', value: waterDays, onChange: onWaterDaysChange },
    { id: `${idPrefix}-feed-days`, label: 'Feed every (days)', value: feedDays, onChange: onFeedDaysChange },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {fields.map(f => (
          <div key={f.id}>
            <label htmlFor={f.id} className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>{f.label}</label>
            <input
              id={f.id}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_SCHEDULE_DAYS}
              step={1}
              aria-describedby={`${idPrefix}-schedule-help`}
              className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
              style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
              value={f.value}
              onChange={e => f.onChange(e.target.value)}
            />
          </div>
        ))}
      </div>
      <p id={`${idPrefix}-schedule-help`} className="text-xs mt-1" style={{ color: invalid ? 'var(--color-overdue)' : 'var(--color-muted-text)' }}>
        {invalid
          ? `Enter whole numbers from 1 to ${MAX_SCHEDULE_DAYS}.`
          : 'Leave blank for no reminders.'}
      </p>
    </div>
  );
}
