'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { usePlants } from '@/hooks/use-plants';
import { useSettings } from '@/hooks/use-settings';
import { daysUntil, careStatus } from '@/lib/care-utils';
import { toast } from 'sonner';
import type { PlantWithGroup } from '@/hooks/use-plants';

type TabType = 'all' | 'watering' | 'feeding';

interface ScheduleRow {
  plant: PlantWithGroup;
  type: 'watering' | 'feeding';
  days: number;
}

export default function SchedulePage() {
  const { data: plants, mutate } = usePlants();
  const { data: settings } = useSettings();
  const [tab, setTab] = useState<TabType>('all');

  const rows = useMemo(() => {
    if (!plants || !settings) return { overdue: [], today: [], upcoming: [], notSet: [] };
    const result: ScheduleRow[] = [];

    plants.forEach(plant => {
      if (tab !== 'feeding') {
        const days = daysUntil(plant.last_watered_at, plant.watering_frequency_days, settings);
        if (days !== null) result.push({ plant, type: 'watering', days });
      }
      if (tab !== 'watering') {
        const days = daysUntil(plant.last_fed_at, plant.feeding_frequency_days, settings);
        if (days !== null) result.push({ plant, type: 'feeding', days });
      }
    });

    const overdue = result.filter(r => r.days < 0).sort((a, b) => a.days - b.days);
    const today = result.filter(r => r.days === 0);
    const upcoming = result.filter(r => r.days > 0 && r.days <= 7).sort((a, b) => a.days - b.days);

    const notSet = plants.filter(p => {
      if (tab === 'all') return !p.watering_frequency_days && !p.feeding_frequency_days;
      if (tab === 'watering') return !p.watering_frequency_days;
      return !p.feeding_frequency_days;
    });

    return { overdue, today, upcoming, notSet };
  }, [plants, settings, tab]);

  const totalPending = rows.overdue.length + rows.today.length;

  async function quickLog(plant: PlantWithGroup, type: 'watering' | 'feeding') {
    const logType = type === 'watering' ? 'watered' : 'fed';
    const res = await fetch('/api/care-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plant_id: plant.id, log_type: logType }),
    });
    if (!res.ok) { toast.error('Failed to log'); return; }
    const log = await res.json();
    toast.success(type === 'watering' ? '💧 Watered!' : '🌱 Fed!', {
      duration: 10000,
      action: {
        label: 'Undo',
        onClick: async () => {
          await fetch(`/api/care-logs/${log.id}`, { method: 'DELETE' });
          mutate();
        },
      },
    });
    mutate();
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>Schedule</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {(['all', 'watering', 'feeding'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-4 py-2 rounded-full text-sm font-medium transition-colors capitalize"
            style={{
              background: tab === t ? 'var(--color-primary-brand)' : 'var(--color-surface)',
              color: tab === t ? 'white' : 'var(--color-muted-text)',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {totalPending === 0 && rows.upcoming.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🌿</div>
          <p className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>All caught up!</p>
          <p className="text-sm mt-2" style={{ color: 'var(--color-muted-text)' }}>No care events needed right now</p>
        </div>
      ) : (
        <div className="space-y-6">
          {rows.overdue.length > 0 && (
            <Section title="Overdue" color="var(--color-overdue)" rows={rows.overdue} onLog={quickLog} />
          )}
          {rows.today.length > 0 && (
            <Section title="Today" color="var(--color-due-soon)" rows={rows.today} onLog={quickLog} />
          )}
          {rows.upcoming.length > 0 && (
            <Section title="Next 7 days" color="var(--color-good)" rows={rows.upcoming} onLog={quickLog} showDays />
          )}
          {rows.notSet.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold mb-2" style={{ color: 'var(--color-muted-text)' }}>Needs setup</h2>
              <div className="space-y-2">
                {rows.notSet.map(plant => (
                  <div key={plant.id} className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--color-surface)' }}>
                    <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{plant.name}</p>
                    <Link href={`/plants/${plant.id}`} className="text-xs px-2 py-1 rounded-lg" style={{ color: 'var(--color-primary-brand)', border: '1px solid currentColor' }}>
                      Set schedule
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, color, rows, onLog, showDays }: {
  title: string;
  color: string;
  rows: { plant: PlantWithGroup; type: 'watering' | 'feeding'; days: number }[];
  onLog: (plant: PlantWithGroup, type: 'watering' | 'feeding') => void;
  showDays?: boolean;
}) {
  return (
    <div>
      <h2 className="text-sm font-semibold mb-2" style={{ color }}>{title}</h2>
      <div className="space-y-2">
        {rows.map(({ plant, type, days }) => (
          <div key={`${plant.id}-${type}`} className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--color-surface)' }}>
            <div className="flex items-center gap-3">
              <span className="text-xl">{type === 'watering' ? '💧' : '🌱'}</span>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{plant.name}</p>
                <p className="text-xs" style={{ color }}>
                  {showDays
                    ? `In ${days} day${days !== 1 ? 's' : ''}`
                    : days === 0 ? 'Today' : `${Math.abs(days)}d overdue`}
                </p>
              </div>
            </div>
            <button
              onClick={() => onLog(plant, type)}
              className="px-3 py-1.5 rounded-xl text-sm font-semibold text-white"
              style={{ background: 'var(--color-primary-brand)' }}
            >
              Log
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
