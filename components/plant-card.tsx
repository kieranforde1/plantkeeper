'use client';
import Image from 'next/image';
import Link from 'next/link';
import { toast } from 'sonner';
import { useSWRConfig } from 'swr';
import { LeafPlaceholder } from './leaf-placeholder';
import { CareStatusChip } from './care-status-chip';
import { daysUntil, careStatus } from '@/lib/care-utils';
import type { PlantWithGroup } from '@/hooks/use-plants';
import type { Settings } from '@/types/supabase';

interface PlantCardProps {
  plant: PlantWithGroup;
  settings: Settings;
  onOptimisticUpdate: (plantId: string, field: 'last_watered_at' | 'last_fed_at', time: string) => void;
  onOptimisticRevert: (plantId: string, field: 'last_watered_at' | 'last_fed_at', prev: string | null) => void;
}

export function PlantCard({ plant, settings, onOptimisticUpdate, onOptimisticRevert }: PlantCardProps) {
  const { mutate } = useSWRConfig();

  const waterDays = daysUntil(plant.last_watered_at, plant.watering_frequency_days, settings);
  const feedDays = daysUntil(plant.last_fed_at, plant.feeding_frequency_days, settings);
  const repotDays = daysUntil(plant.last_repotted_at, null, settings); // no frequency for repotting

  const waterStatus = careStatus(waterDays, settings);
  const feedStatus = careStatus(feedDays, settings);

  async function quickLog(type: 'watered' | 'fed', e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    const field = type === 'watered' ? 'last_watered_at' : 'last_fed_at';
    const prevValue = plant[field];
    const now = new Date().toISOString();

    onOptimisticUpdate(plant.id, field, now);

    let toastId: string | number | undefined;

    try {
      const res = await fetch('/api/care-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plant_id: plant.id, log_type: type }),
      });
      if (!res.ok) throw new Error();
      const log = await res.json();

      toastId = toast.success(type === 'watered' ? '💧 Watered!' : '🌱 Fed!', {
        duration: 10000,
        action: {
          label: 'Undo',
          onClick: async () => {
            toast.dismiss(toastId);
            onOptimisticRevert(plant.id, field, prevValue);
            await fetch(`/api/care-logs/${log.id}`, { method: 'DELETE' });
            mutate('/api/plants');
          },
        },
      });
    } catch {
      onOptimisticRevert(plant.id, field, prevValue);
      toast.error('Failed to log care event');
    }
  }

  return (
    <Link href={`/plants/${plant.id}`} className="block min-w-0">
      <div className="rounded-2xl overflow-hidden shadow-sm relative group" style={{ background: 'var(--color-surface)' }}>
        {/* Photo */}
        <div className="relative h-40 w-full">
          {plant.photo_url ? (
            <Image
              src={plant.photo_url}
              alt={plant.common_name ?? plant.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 50vw, 33vw"
            />
          ) : (
            <LeafPlaceholder className="h-full w-full" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

          {/* Toxicity warning */}
          {plant.toxicity && plant.toxicity !== 'non-toxic' && (
            <div className="absolute top-2 right-2 text-lg" title={plant.toxicity}>⚠️</div>
          )}

          {/* Plant name overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <p className="text-white font-semibold text-base leading-tight truncate">{plant.name}</p>
            {plant.common_name && (
              <p className="text-white/70 text-sm truncate">{plant.common_name}</p>
            )}
          </div>
        </div>

        {/* Card body */}
        <div className="p-3 space-y-2">
          {/* Room + group */}
          <div className="flex items-center gap-2 flex-wrap">
            {plant.room && (
              <span className="text-sm" style={{ color: 'var(--color-muted-text)' }}>📍 {plant.room}</span>
            )}
            {plant.watering_group && (
              <span className="flex items-center gap-1 text-sm" style={{ color: 'var(--color-muted-text)' }}>
                <span
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ background: plant.watering_group.color }}
                />
                {plant.watering_group.name}
              </span>
            )}
          </div>

          {/* Status chips */}
          <div className="flex gap-1 flex-wrap">
            <CareStatusChip type="Watering" status={waterStatus} daysUntil={waterDays} />
            <CareStatusChip type="Feeding" status={feedStatus} daysUntil={feedDays} />
            {plant.last_repotted_at && (
              <CareStatusChip type="Repotting" status="good" daysUntil={repotDays} />
            )}
          </div>

          {/* Quick actions */}
          <div className="flex gap-2 pt-1">
            <button
              onClick={(e) => quickLog('watered', e)}
              className="flex-1 py-2.5 rounded-lg text-base font-medium transition-opacity hover:opacity-80 active:scale-95"
              style={{ background: '#7B9E8720', color: 'var(--color-primary-brand)' }}
              aria-label={`Water ${plant.name}`}
            >
              💧 Water
            </button>
            <button
              onClick={(e) => quickLog('fed', e)}
              className="flex-1 py-2.5 rounded-lg text-base font-medium transition-opacity hover:opacity-80 active:scale-95"
              style={{ background: '#5CA87A20', color: '#5CA87A' }}
              aria-label={`Feed ${plant.name}`}
            >
              🌱 Feed
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
