'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { usePlants, type PlantWithGroup } from '@/hooks/use-plants';
import { useSettings } from '@/hooks/use-settings';
import { PlantCard } from '@/components/plant-card';
import { PlantCardSkeleton } from '@/components/plant-card-skeleton';
import { daysUntil, careStatus, isSnoozeActive, isWinterActive } from '@/lib/care-utils';
import { format } from 'date-fns';
import { useSWRConfig } from 'swr';

type Filter = 'all' | 'overdue' | 'due-soon' | string;

export default function Dashboard() {
  const { data: plants, isLoading: plantsLoading, mutate: mutatePlants } = usePlants();
  const { data: settings } = useSettings();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [dismissedBanners, setDismissedBanners] = useState<string[]>([]);

  const rooms = useMemo(() => {
    if (!plants) return [];
    return [...new Set(plants.map(p => p.room).filter(Boolean))] as string[];
  }, [plants]);

  const filterTabs = [
    { key: 'all', label: 'All' },
    { key: 'overdue', label: '🔴 Overdue' },
    { key: 'due-soon', label: '🟡 Due Soon' },
    ...rooms.map(room => ({ key: `room:${room}`, label: `📍 ${room}` })),
  ];

  const filtered = useMemo(() => {
    if (!plants || !settings) return [];
    let list = plants;

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) || (p.common_name ?? '').toLowerCase().includes(q)
      );
    }

    if (filter === 'overdue') {
      list = list.filter(p => {
        const wd = daysUntil(p.last_watered_at, p.watering_frequency_days, settings);
        const fd = daysUntil(p.last_fed_at, p.feeding_frequency_days, settings);
        return careStatus(wd, settings) === 'overdue' || careStatus(fd, settings) === 'overdue';
      });
    } else if (filter === 'due-soon') {
      list = list.filter(p => {
        const wd = daysUntil(p.last_watered_at, p.watering_frequency_days, settings);
        const fd = daysUntil(p.last_fed_at, p.feeding_frequency_days, settings);
        return careStatus(wd, settings) === 'due-soon' || careStatus(fd, settings) === 'due-soon';
      });
    } else if (filter.startsWith('room:')) {
      const room = filter.slice(5);
      list = list.filter(p => p.room === room);
    }

    return list;
  }, [plants, settings, filter, search]);

  const byRoom = useMemo(() => {
    const map = new Map<string, PlantWithGroup[]>();
    filtered.forEach(p => {
      const key = p.room || 'No room';
      map.set(key, [...(map.get(key) ?? []), p]);
    });
    return [...map.entries()].sort(([a], [b]) =>
      a === 'No room' ? 1 : b === 'No room' ? -1 : a.localeCompare(b)
    );
  }, [filtered]);

  function handleOptimisticUpdate(plantId: string, field: 'last_watered_at' | 'last_fed_at', time: string) {
    mutatePlants(
      (current) => current?.map(p => p.id === plantId ? { ...p, [field]: time } : p),
      false
    );
  }

  function handleOptimisticRevert(plantId: string, field: 'last_watered_at' | 'last_fed_at', prev: string | null) {
    mutatePlants(
      (current) => current?.map(p => p.id === plantId ? { ...p, [field]: prev } : p),
      false
    );
  }

  const groupsNeedingWater = useMemo(() => {
    if (!plants || !settings) return [];
    const groupMap = new Map<string, { group: PlantWithGroup['watering_group'], total: number, due: number }>();
    plants.forEach(p => {
      if (!p.watering_group) return;
      const gid = p.watering_group.id;
      const entry = groupMap.get(gid) ?? { group: p.watering_group, total: 0, due: 0 };
      entry.total++;
      const wd = daysUntil(p.last_watered_at, p.watering_frequency_days, settings);
      if (careStatus(wd, settings) === 'overdue' || careStatus(wd, settings) === 'due-soon') entry.due++;
      groupMap.set(gid, entry);
    });
    return [...groupMap.values()].filter(e => e.due / e.total > 0.5);
  }, [plants, settings]);

  return (
    <div className="p-4 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-plus-jakarta), system-ui', color: 'var(--color-text)' }}>
          My Plants
        </h1>
        <Link
          href="/plants/new"
          className="px-4 py-2.5 rounded-xl text-base font-semibold text-white"
          style={{ background: 'var(--color-primary-brand)' }}
        >
          + Add Plant
        </Link>
      </div>

      {/* Banners */}
      {settings && isSnoozeActive(settings) && !dismissedBanners.includes('snooze') && (
        <div className="mb-3 p-3 rounded-xl flex items-center justify-between text-sm" style={{ background: '#6B72801A', color: 'var(--color-muted-text)' }}>
          <span>⏸ Holiday mode active — schedules paused until {format(new Date(settings.snooze_until!), 'MMM d')}</span>
          <button onClick={() => setDismissedBanners(b => [...b, 'snooze'])} className="ml-2 opacity-60 hover:opacity-100">✕</button>
        </div>
      )}
      {settings && isWinterActive(settings) && !dismissedBanners.includes('winter') && (
        <div className="mb-3 p-3 rounded-xl flex items-center justify-between text-sm" style={{ background: '#7B9E8720', color: 'var(--color-primary-brand)' }}>
          <span>❄️ Winter tip: most plants need less water in winter — consider extending watering intervals.</span>
          <button onClick={() => setDismissedBanners(b => [...b, 'winter'])} className="ml-2 opacity-60 hover:opacity-100">✕</button>
        </div>
      )}
      {groupsNeedingWater.map(({ group, due }) => group && !dismissedBanners.includes(`group:${group.id}`) && (
        <div key={group.id} className="mb-3 p-3 rounded-xl flex items-center justify-between text-sm" style={{ background: '#7B9E8720', color: 'var(--color-primary-brand)' }}>
          <span>💧 {due} plants in <strong>{group.name}</strong> are due for watering.</span>
          <div className="flex gap-2 items-center">
            <button
              onClick={async () => {
                await fetch(`/api/groups/${group.id}/water`, { method: 'POST' });
                mutatePlants();
              }}
              className="px-3 py-1 rounded-lg text-xs font-semibold text-white"
              style={{ background: 'var(--color-primary-brand)' }}
            >
              Water all
            </button>
            <button onClick={() => setDismissedBanners(b => [...b, `group:${group.id}`])} className="opacity-60 hover:opacity-100">✕</button>
          </div>
        </div>
      ))}

      {/* Search */}
      <input
        type="search"
        placeholder="Search plants…"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full mb-3 px-4 py-3 rounded-xl text-base border outline-none"
        style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
      />

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-none">
        {filterTabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className="whitespace-nowrap px-4 py-2 rounded-full text-base font-medium transition-colors"
            style={{
              background: filter === tab.key ? 'var(--color-primary-brand)' : 'var(--color-surface)',
              color: filter === tab.key ? 'white' : 'var(--color-muted-text)',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {plantsLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <PlantCardSkeleton key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🌱</div>
          <p className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
            {plants?.length === 0 ? 'No plants yet' : 'No plants match your filters'}
          </p>
          {plants?.length === 0 && (
            <Link
              href="/plants/new"
              className="inline-block mt-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white"
              style={{ background: 'var(--color-primary-brand)' }}
            >
              Add your first plant
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {byRoom.map(([room, roomPlants]) => {
            const dueCount = settings
              ? roomPlants.filter(p => {
                  const s = careStatus(daysUntil(p.last_watered_at, p.watering_frequency_days, settings), settings);
                  return s === 'overdue' || s === 'due-soon';
                }).length
              : 0;
            return (
              <section key={room}>
                <div className="flex items-baseline justify-between mb-2">
                  <h2 className="text-xl font-semibold" style={{ color: 'var(--color-text)' }}>📍 {room}</h2>
                  <span className="text-sm" style={{ color: 'var(--color-muted-text)' }}>
                    {dueCount > 0 ? `${dueCount} of ${roomPlants.length} to water` : `${roomPlants.length} plants · all watered`}
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {roomPlants.map(plant => settings && (
                    <PlantCard
                      key={plant.id}
                      plant={plant}
                      settings={settings}
                      onOptimisticUpdate={handleOptimisticUpdate}
                      onOptimisticRevert={handleOptimisticRevert}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
