'use client';
import { use } from 'react';
import { usePlant } from '@/hooks/use-plant';
import { useSettings } from '@/hooks/use-settings';
import Image from 'next/image';
import { LeafPlaceholder } from '@/components/leaf-placeholder';
import { CareStatusChip } from '@/components/care-status-chip';
import { daysUntil, careStatus } from '@/lib/care-utils';
import { formatDistanceToNow, format } from 'date-fns';
import { toast } from 'sonner';
import { useState } from 'react';
import Link from 'next/link';
import { RetirePlantDialog } from '@/components/retire-plant-dialog';
import { QuickLogSheet } from '@/components/quick-log-sheet';
import { DiagnoseSheet } from '@/components/diagnose-sheet';
import { MoveRoomDialog } from '@/components/move-room-dialog';
import { ScheduleDialog } from '@/components/schedule-dialog';

const LOG_ICONS: Record<string, string> = {
  watered: '💧',
  fed: '🌱',
  repotted: '🪴',
  moved: '📍',
  photo: '📷',
  note: '📝',
  health_check: '🔍',
};

export default function PlantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: plant, mutate } = usePlant(id);
  const { data: settings } = useSettings();
  const [menuOpen, setMenuOpen] = useState(false);
  const [retireOpen, setRetireOpen] = useState(false);
  const [moveRoomOpen, setMoveRoomOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [diagnoseOpen, setDiagnoseOpen] = useState(false);
  const [logOpen, setLogOpen] = useState<'watered' | 'fed' | 'repotted' | 'note' | null>(null);
  const [accordionOpen, setAccordionOpen] = useState(false);
  const [repotOpen, setRepotOpen] = useState(false);

  if (!plant || !settings) {
    return (
      <div className="p-4 space-y-4">
        <div className="h-48 rounded-2xl bg-gray-100 animate-pulse" />
        <div className="h-6 bg-gray-100 rounded animate-pulse w-3/4" />
        <div className="h-4 bg-gray-100 rounded animate-pulse w-1/2" />
      </div>
    );
  }

  const waterDays = daysUntil(plant.last_watered_at, plant.watering_frequency_days, settings);
  const feedDays = daysUntil(plant.last_fed_at, plant.feeding_frequency_days, settings);
  const waterStatusVal = careStatus(waterDays, settings);
  const feedStatusVal = careStatus(feedDays, settings);

  const neverRepotted = !plant.last_repotted_at;
  const repottedLongAgo = plant.last_repotted_at
    ? (Date.now() - new Date(plant.last_repotted_at).getTime()) > 18 * 30 * 24 * 60 * 60 * 1000
    : false;
  const showRepottingWarning = neverRepotted || repottedLongAgo;

  function buildPrompt(): string {
    if (!plant) return '';
    const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    const waterStatus = waterStatusVal === 'overdue'
      ? `OVERDUE by ${Math.abs(waterDays!)} day(s)`
      : waterStatusVal === 'due-soon'
      ? `Due in ${waterDays} day(s)`
      : waterDays !== null ? `OK — next in ${waterDays} day(s)` : 'Not set';

    const feedStatus = feedStatusVal === 'overdue'
      ? `OVERDUE by ${Math.abs(feedDays!)} day(s)`
      : feedStatusVal === 'due-soon'
      ? `Due in ${feedDays} day(s)`
      : feedDays !== null ? `OK — next in ${feedDays} day(s)` : 'Not set';

    const repotStatus = plant.last_repotted_at
      ? `Last repotted ${formatDistanceToNow(new Date(plant.last_repotted_at))} ago${showRepottingWarning ? ' (may be due)' : ''}`
      : 'Never repotted';

    const lines: string[] = [
      `You are a plant care assistant. Today is ${today}.`,
      ``,
      `## My plant: ${plant.name}`,
      plant.common_name ? `Common name: ${plant.common_name}` : '',
      plant.scientific_name ? `Scientific name: ${plant.scientific_name}` : '',
      plant.room ? `Location: ${plant.room}` : '',
      plant.date_acquired ? `Acquired: ${plant.date_acquired}` : '',
      plant.pot_diameter_cm || plant.pot_type ? `Pot: ${[plant.pot_diameter_cm ? `${plant.pot_diameter_cm}cm` : null, plant.pot_type].filter(Boolean).join(', ')}` : '',
      ``,
      `## Current care status`,
      `- Watering: ${waterStatus} (schedule: every ${plant.watering_frequency_days ?? '?'} days${plant.last_watered_at ? `, last watered ${formatDistanceToNow(new Date(plant.last_watered_at))} ago` : ', never watered'})`,
      `- Feeding: ${feedStatus} (schedule: every ${plant.feeding_frequency_days ?? '?'} days${plant.feed_type ? ` with ${plant.feed_type}` : ''}${plant.last_fed_at ? `, last fed ${formatDistanceToNow(new Date(plant.last_fed_at))} ago` : ', never fed'})`,
      `- Repotting: ${repotStatus}`,
      ``,
      `## Care requirements`,
      plant.light_requirement ? `- Light: ${plant.light_requirement}` : '',
      plant.humidity_preference ? `- Humidity: ${plant.humidity_preference}` : '',
      (plant.temperature_min_c || plant.temperature_max_c) ? `- Temperature: ${plant.temperature_min_c ?? '?'}–${plant.temperature_max_c ?? '?'}°C` : '',
      plant.difficulty ? `- Difficulty: ${plant.difficulty}` : '',
      plant.toxicity ? `- Toxicity: ${plant.toxicity}` : '',
      ``,
    ];

    if (plant.positioning_notes || plant.repotting_notes || plant.seasonal_notes || plant.common_problems?.length) {
      lines.push(`## Species notes`);
      if (plant.positioning_notes) lines.push(`- Positioning: ${plant.positioning_notes}`);
      if (plant.repotting_notes) lines.push(`- Repotting: ${plant.repotting_notes}`);
      if (plant.seasonal_notes) lines.push(`- Seasonal: ${plant.seasonal_notes}`);
      if (plant.common_problems?.length) lines.push(`- Common problems: ${plant.common_problems.join(', ')}`);
      lines.push('');
    }

    const recentLogs = (plant.care_logs ?? []).slice(0, 10);
    if (recentLogs.length) {
      lines.push(`## Recent care history (last ${recentLogs.length} events)`);
      recentLogs.forEach(log => {
        const date = format(new Date(log.logged_at), 'd MMM yyyy');
        const notes = log.notes ? ` — ${log.notes}` : '';
        lines.push(`- ${date}: ${log.log_type.replace('_', ' ')}${notes}`);
      });
      lines.push('');
    }

    lines.push(`Based on everything above, what should I prioritise for this plant right now? Are there any issues I should be aware of or actions I should take?`);

    return lines.filter(l => l !== null).join('\n');
  }

  async function logCare(logType: string, notes?: string) {
    const res = await fetch('/api/care-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plant_id: id, log_type: logType, notes }),
    });
    if (!res.ok) { toast.error('Failed to log care event'); return; }
    const log = await res.json();
    toast.success(`${LOG_ICONS[logType] ?? '✅'} Logged!`, {
      duration: 10000,
      action: {
        label: 'Undo',
        onClick: async () => {
          await fetch(`/api/care-logs/${log.id}`, { method: 'DELETE' });
          mutate();
          toast.success('Undone');
        },
      },
    });
    mutate();
    setLogOpen(null);
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Hero */}
      <div className="relative h-56 w-full">
        {plant.photo_url ? (
          <Image src={plant.photo_url} alt={plant.name} fill className="object-cover" />
        ) : (
          <LeafPlaceholder className="h-full w-full" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute top-4 left-4">
          <Link href="/" className="text-white/80 hover:text-white text-sm">← Back</Link>
        </div>
        <div className="absolute top-4 right-4">
          <div className="relative">
            <button
              onClick={() => setMenuOpen(m => !m)}
              className="text-white text-xl w-8 h-8 flex items-center justify-center rounded-full"
              style={{ background: 'rgba(0,0,0,0.3)' }}
            >
              ⋯
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-10 rounded-xl shadow-lg overflow-hidden z-10" style={{ background: 'var(--color-surface)', minWidth: '180px' }}>
                <button
                  className="block w-full text-left px-4 py-3 text-sm hover:bg-gray-50"
                  style={{ color: 'var(--color-text)' }}
                  onClick={() => { setMenuOpen(false); setMoveRoomOpen(true); }}
                >
                  📍 Move room
                </button>
                <button
                  className="block w-full text-left px-4 py-3 text-sm hover:bg-red-50"
                  style={{ color: 'var(--color-overdue)' }}
                  onClick={() => { setMenuOpen(false); setRetireOpen(true); }}
                >
                  🌿 Retire plant
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="absolute bottom-4 left-4 right-4">
          <h1 className="text-2xl font-bold text-white">{plant.name}</h1>
          {plant.scientific_name && <p className="text-white/70 text-sm italic">{plant.scientific_name}</p>}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Badges */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setMoveRoomOpen(true)}
            className="px-3 py-1 rounded-full text-xs font-medium"
            style={{ background: '#7B9E8720', color: 'var(--color-primary-brand)' }}
          >
            📍 {plant.room ?? 'Add room'}
          </button>
          {plant.watering_group && (
            <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium" style={{ background: '#7B9E8720', color: 'var(--color-primary-brand)' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: plant.watering_group.color }} />
              {plant.watering_group.name}
            </span>
          )}
          {plant.difficulty && <span className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: '#e5e7eb', color: 'var(--color-muted-text)' }}>{plant.difficulty}</span>}
          {plant.toxicity && plant.toxicity !== 'non-toxic' && (
            <span className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: '#E05C5C20', color: 'var(--color-overdue)' }}>⚠️ {plant.toxicity}</span>
          )}
        </div>

        {/* Diagnose */}
        <button
          onClick={() => setDiagnoseOpen(true)}
          className="w-full py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2"
          style={{ background: 'var(--color-secondary-brand)' }}
        >
          🔬 Diagnose plant
        </button>

        {/* Care status panel */}
        <div className="rounded-2xl p-4 space-y-3" style={{ background: 'var(--color-surface)' }}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm" style={{ color: 'var(--color-muted-text)' }}>CARE STATUS</h2>
            <button
              onClick={() => setScheduleOpen(true)}
              className="text-xs px-2 py-1 rounded-lg"
              style={{ color: 'var(--color-primary-brand)', border: '1px solid currentColor' }}
            >
              {plant.watering_frequency_days || plant.feeding_frequency_days ? 'Edit schedule' : 'Set schedule'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CareStatusChip type="Watering" status={waterStatusVal} daysUntil={waterDays} />
              {waterDays !== null && (
                <span className="text-xs" style={{ color: 'var(--color-muted-text)' }}>
                  {waterDays < 0 ? `Overdue by ${Math.abs(waterDays)}d` : waterDays === 0 ? 'Due today' : `In ${waterDays}d`}
                </span>
              )}
            </div>
            <button
              onClick={() => setLogOpen('watered')}
              className="px-3 py-1.5 rounded-xl text-sm font-semibold text-white"
              style={{ background: 'var(--color-primary-brand)' }}
            >
              💧 Water now
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CareStatusChip type="Feeding" status={feedStatusVal} daysUntil={feedDays} />
              {feedDays !== null && (
                <span className="text-xs" style={{ color: 'var(--color-muted-text)' }}>
                  {feedDays < 0 ? `Overdue by ${Math.abs(feedDays)}d` : feedDays === 0 ? 'Due today' : `In ${feedDays}d`}
                </span>
              )}
            </div>
            <button
              onClick={() => setLogOpen('fed')}
              className="px-3 py-1.5 rounded-xl text-sm font-semibold text-white"
              style={{ background: '#5CA87A' }}
            >
              🌱 Feed now
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <button
                onClick={() => setRepotOpen(o => !o)}
                className="flex items-center gap-1 text-left"
              >
                <span className="text-sm" style={{ color: 'var(--color-text)' }}>🪴 Repotting</span>
                {showRepottingWarning && <span className="ml-1 text-xs" style={{ color: 'var(--color-due-soon)' }}>⚠️ May be due</span>}
                <span className="text-xs ml-1" style={{ color: 'var(--color-muted-text)' }}>{repotOpen ? '▲' : '▼'}</span>
              </button>
              <button
                onClick={() => setLogOpen('repotted')}
                className="px-3 py-1.5 rounded-xl text-sm font-semibold"
                style={{ background: '#e5e7eb', color: 'var(--color-text)' }}
              >
                Log repot
              </button>
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted-text)' }}>
              {plant.last_repotted_at
                ? `Last repotted ${formatDistanceToNow(new Date(plant.last_repotted_at))} ago`
                : 'Never repotted'}
            </p>
            {repotOpen && (
              <div className="mt-3 space-y-2">
                {showRepottingWarning && (
                  <p className="text-xs p-3 rounded-xl" style={{ background: '#E8A83820', color: 'var(--color-due-soon)' }}>
                    {neverRepotted
                      ? 'This plant has never been repotted. Plants are often pot-bound when purchased and may need a slightly larger pot to thrive.'
                      : `Last repotted ${formatDistanceToNow(new Date(plant.last_repotted_at!))} ago — most houseplants benefit from repotting every 1–2 years as roots fill their current pot.`}
                  </p>
                )}
                {plant.repotting_notes && (
                  <p className="text-xs p-3 rounded-xl" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
                    💡 {plant.repotting_notes}
                  </p>
                )}
                {(plant.pot_diameter_cm || plant.pot_type) && (
                  <p className="text-xs" style={{ color: 'var(--color-muted-text)' }}>
                    Current pot: {[plant.pot_diameter_cm ? `${plant.pot_diameter_cm}cm` : null, plant.pot_type].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Care info accordion */}
        <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--color-surface)' }}>
          <button
            onClick={() => setAccordionOpen(o => !o)}
            className="w-full flex items-center justify-between p-4 text-sm font-semibold"
            style={{ color: 'var(--color-text)' }}
          >
            Care information
            <span>{accordionOpen ? '▲' : '▼'}</span>
          </button>
          {accordionOpen && (
            <div className="px-4 pb-4 space-y-3 text-sm border-t" style={{ borderColor: '#e5e7eb' }}>
              {plant.light_requirement && <InfoRow label="Light" value={plant.light_requirement} />}
              {plant.humidity_preference && <InfoRow label="Humidity" value={plant.humidity_preference} />}
              {(plant.temperature_min_c || plant.temperature_max_c) && (
                <InfoRow label="Temperature" value={`${plant.temperature_min_c ?? '?'}–${plant.temperature_max_c ?? '?'}°C`} />
              )}
              {plant.feed_type && <InfoRow label="Feed type" value={plant.feed_type} />}
              {plant.positioning_notes && <InfoRow label="Positioning" value={plant.positioning_notes} />}
              {plant.repotting_notes && <InfoRow label="Repotting" value={plant.repotting_notes} />}
              {plant.seasonal_notes && <InfoRow label="Seasonal" value={plant.seasonal_notes} />}
              {plant.common_problems?.length ? (
                <div className="pt-1">
                  <p className="font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Common problems</p>
                  <div className="flex flex-wrap gap-1">
                    {plant.common_problems.map(p => (
                      <span key={p} className="px-2 py-1 rounded-full text-xs" style={{ background: '#E05C5C15', color: 'var(--color-overdue)' }}>{p}</span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Copy AI prompt */}
        <button
          onClick={() => {
            navigator.clipboard.writeText(buildPrompt());
            toast.success('Prompt copied — paste it into any AI chat');
          }}
          className="w-full py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2"
          style={{ background: 'var(--color-surface)', border: '1px solid #e5e7eb', color: 'var(--color-muted-text)' }}
        >
          📋 Copy AI prompt
        </button>

        {/* Care history timeline */}
        <div>
          <h2 className="font-semibold mb-3" style={{ color: 'var(--color-text)' }}>Care history</h2>
          {plant.care_logs?.length === 0 ? (
            <p className="text-sm text-center py-4" style={{ color: 'var(--color-muted-text)' }}>No care events logged yet</p>
          ) : (
            <div className="space-y-2">
              {plant.care_logs?.map(log => (
                <div key={log.id} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: 'var(--color-surface)' }}>
                  <span className="text-xl">{LOG_ICONS[log.log_type] ?? '📝'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium capitalize" style={{ color: 'var(--color-text)' }}>{log.log_type.replace('_', ' ')}</p>
                      <p className="text-xs" style={{ color: 'var(--color-muted-text)' }}>{formatDistanceToNow(new Date(log.logged_at))} ago</p>
                    </div>
                    {log.notes && <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--color-muted-text)' }}>{log.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sticky action bar */}
      <div
        className="fixed bottom-0 left-0 right-0 md:left-60 flex gap-2 p-3 pb-safe border-t z-40"
        style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb' }}
      >
        <button onClick={() => setLogOpen('watered')} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white" style={{ background: 'var(--color-primary-brand)' }}>💧 Water</button>
        <button onClick={() => setLogOpen('fed')} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white" style={{ background: '#5CA87A' }}>🌱 Feed</button>
        <button onClick={() => setLogOpen('note')} className="flex-1 py-2.5 rounded-xl text-sm font-semibold" style={{ background: '#e5e7eb', color: 'var(--color-text)' }}>📝 Note</button>
      </div>

      {logOpen && (
        <QuickLogSheet
          logType={logOpen}
          onConfirm={(notes) => logCare(logOpen, notes)}
          onClose={() => setLogOpen(null)}
        />
      )}

      <RetirePlantDialog
        open={retireOpen}
        plantId={id}
        onClose={() => setRetireOpen(false)}
        onRetired={() => { window.location.href = '/'; }}
      />

      <MoveRoomDialog
        open={moveRoomOpen}
        plantId={id}
        currentRoom={plant.room}
        onClose={() => setMoveRoomOpen(false)}
        onMoved={() => { setMoveRoomOpen(false); mutate(); toast.success('📍 Room updated'); }}
      />

      <ScheduleDialog
        open={scheduleOpen}
        plantId={id}
        currentWaterDays={plant.watering_frequency_days}
        currentFeedDays={plant.feeding_frequency_days}
        onClose={() => setScheduleOpen(false)}
        onSaved={() => { setScheduleOpen(false); mutate(); }}
      />

      {diagnoseOpen && (
        <DiagnoseSheet
          plantId={id}
          plantName={plant.name}
          commonName={plant.common_name}
          scientificName={plant.scientific_name}
          onClose={() => setDiagnoseOpen(false)}
          onSaved={() => { setDiagnoseOpen(false); mutate(); toast.success('🔬 Diagnosis saved to care log'); }}
        />
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2 pt-2">
      <span className="font-medium w-24 shrink-0" style={{ color: 'var(--color-muted-text)' }}>{label}</span>
      <span style={{ color: 'var(--color-text)' }}>{value}</span>
    </div>
  );
}
