'use client';
import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import type { Settings } from '@/types/supabase';
import Link from 'next/link';

const fetcher = (url: string) => fetch(url).then(r => r.json());

const TIMEZONES = [
  'UTC', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'America/New_York',
  'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Toronto',
  'Australia/Sydney', 'Asia/Tokyo', 'Asia/Singapore',
];

export default function SettingsPage() {
  const { data: settings, mutate } = useSWR<Settings>('/api/settings', fetcher);
  const { data: rooms, mutate: mutateRooms } = useSWR<string[]>('/api/rooms', fetcher);
  const { theme, setTheme } = useTheme();

  const [email, setEmail] = useState('');
  const [tz, setTz] = useState('UTC');
  const [hour, setHour] = useState(8);
  const [snoozeUntil, setSnoozeUntil] = useState('');
  const [winterMode, setWinterMode] = useState(false);
  const [renameTarget, setRenameTarget] = useState<string | null>(null);
  const [renameTo, setRenameTo] = useState('');
  const [showRetired, setShowRetired] = useState(false);
  const { data: retiredPlants } = useSWR(showRetired ? '/api/plants/retired' : null, fetcher);

  useEffect(() => {
    if (settings) {
      setEmail(settings.reminder_email ?? '');
      setTz(settings.reminder_tz ?? 'UTC');
      setHour(settings.reminder_hour ?? 8);
      setSnoozeUntil(settings.snooze_until ?? '');
      setWinterMode(settings.winter_mode ?? false);
    }
  }, [settings]);

  async function saveSettings(updates: Partial<Settings>) {
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (res.ok) { toast.success('Settings saved'); mutate(); }
    else toast.error('Failed to save settings');
  }

  async function handleRenameRoom(oldName: string) {
    if (!renameTo.trim()) return;
    await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oldName, newName: renameTo }),
    });
    setRenameTarget(null);
    setRenameTo('');
    mutateRooms();
    toast.success('Room renamed');
  }

  async function handleDeleteRoom(name: string) {
    await fetch('/api/plants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room_filter: name, room: null }),
    }).catch(() => {});
    mutateRooms();
    toast.success('Room deleted');
  }

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>Settings</h1>

      {/* Reminder email */}
      <section>
        <h2 className="text-sm font-semibold mb-3 uppercase tracking-wide" style={{ color: 'var(--color-muted-text)' }}>Daily reminder</h2>
        <div className="rounded-2xl p-4 space-y-3" style={{ background: 'var(--color-surface)' }}>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Email</label>
            <input
              type="email"
              className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
              style={{ background: 'var(--color-bg)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Timezone</label>
              <select
                className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
                style={{ background: 'var(--color-bg)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
                value={tz}
                onChange={e => setTz(e.target.value)}
              >
                {TIMEZONES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Hour (0–23)</label>
              <input
                type="number"
                min={0}
                max={23}
                className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
                style={{ background: 'var(--color-bg)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
                value={hour}
                onChange={e => setHour(Number(e.target.value))}
              />
            </div>
          </div>
          <button
            onClick={() => saveSettings({ reminder_email: email, reminder_tz: tz, reminder_hour: hour })}
            className="w-full py-2.5 rounded-xl font-semibold text-white"
            style={{ background: 'var(--color-primary-brand)' }}
          >
            Save reminder settings
          </button>
        </div>
      </section>

      {/* Holiday mode */}
      <section>
        <h2 className="text-sm font-semibold mb-3 uppercase tracking-wide" style={{ color: 'var(--color-muted-text)' }}>Holiday mode</h2>
        <div className="rounded-2xl p-4 space-y-3" style={{ background: 'var(--color-surface)' }}>
          <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>Pause all overdue indicators until a date</p>
          <div className="flex gap-3">
            <input
              type="date"
              className="flex-1 px-3 py-2 rounded-xl text-sm border outline-none"
              style={{ background: 'var(--color-bg)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
              value={snoozeUntil}
              onChange={e => setSnoozeUntil(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
            />
            <button
              onClick={() => saveSettings({ snooze_until: snoozeUntil || null })}
              className="px-4 py-2 rounded-xl font-semibold text-white"
              style={{ background: 'var(--color-primary-brand)' }}
            >
              Save
            </button>
            {snoozeUntil && (
              <button
                onClick={() => { setSnoozeUntil(''); saveSettings({ snooze_until: null }); }}
                className="px-4 py-2 rounded-xl text-sm"
                style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Winter mode */}
      <section>
        <h2 className="text-sm font-semibold mb-3 uppercase tracking-wide" style={{ color: 'var(--color-muted-text)' }}>Winter mode</h2>
        <div className="rounded-2xl p-4 flex items-center justify-between" style={{ background: 'var(--color-surface)' }}>
          <div>
            <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>Winter mode</p>
            <p className="text-xs" style={{ color: 'var(--color-muted-text)' }}>Extends watering intervals by 30% (also auto-activates Nov–Feb)</p>
          </div>
          <button
            onClick={() => { const newVal = !winterMode; setWinterMode(newVal); saveSettings({ winter_mode: newVal }); }}
            className="w-12 h-6 rounded-full transition-colors relative"
            style={{ background: winterMode ? 'var(--color-primary-brand)' : '#e5e7eb' }}
            role="switch"
            aria-checked={winterMode}
          >
            <span className="absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform" style={{ left: winterMode ? '26px' : '2px' }} />
          </button>
        </div>
      </section>

      {/* Rooms */}
      <section>
        <h2 className="text-sm font-semibold mb-3 uppercase tracking-wide" style={{ color: 'var(--color-muted-text)' }}>Rooms</h2>
        <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--color-surface)' }}>
          {!rooms?.length ? (
            <p className="text-sm p-4" style={{ color: 'var(--color-muted-text)' }}>No rooms yet — add a room when creating a plant</p>
          ) : rooms.map(room => (
            <div key={room} className="flex items-center gap-2 px-4 py-3 border-b last:border-0" style={{ borderColor: '#e5e7eb' }}>
              {renameTarget === room ? (
                <>
                  <input
                    type="text"
                    className="flex-1 px-3 py-1.5 rounded-xl text-sm border outline-none"
                    style={{ background: 'var(--color-bg)', borderColor: '#e5e7eb' }}
                    value={renameTo}
                    onChange={e => setRenameTo(e.target.value)}
                    autoFocus
                  />
                  <button onClick={() => handleRenameRoom(room)} className="px-2 py-1 text-xs rounded-lg text-white" style={{ background: 'var(--color-primary-brand)' }}>Save</button>
                  <button onClick={() => setRenameTarget(null)} className="px-2 py-1 text-xs rounded-lg" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>Cancel</button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm" style={{ color: 'var(--color-text)' }}>📍 {room}</span>
                  <button onClick={() => { setRenameTarget(room); setRenameTo(room); }} className="text-xs px-2 py-1 rounded-lg" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>Rename</button>
                  <button onClick={() => handleDeleteRoom(room)} className="text-xs px-2 py-1 rounded-lg" style={{ color: 'var(--color-overdue)', border: '1px solid #e5e7eb' }}>Delete</button>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Watering groups link */}
      <section>
        <h2 className="text-sm font-semibold mb-3 uppercase tracking-wide" style={{ color: 'var(--color-muted-text)' }}>Watering groups</h2>
        <Link href="/groups" className="block rounded-2xl p-4 text-sm font-medium" style={{ background: 'var(--color-surface)', color: 'var(--color-primary-brand)' }}>
          Manage watering groups →
        </Link>
      </section>

      {/* Dark mode */}
      <section>
        <h2 className="text-sm font-semibold mb-3 uppercase tracking-wide" style={{ color: 'var(--color-muted-text)' }}>Appearance</h2>
        <div className="rounded-2xl p-4 flex gap-2" style={{ background: 'var(--color-surface)' }}>
          {(['system', 'light', 'dark'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className="flex-1 py-2 rounded-xl text-sm font-medium capitalize transition-colors"
              style={{
                background: theme === t ? 'var(--color-primary-brand)' : '#e5e7eb',
                color: theme === t ? 'white' : 'var(--color-muted-text)',
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      {/* Retired plants */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide" style={{ color: 'var(--color-muted-text)' }}>Retired plants</h2>
          <button
            onClick={() => setShowRetired(s => !s)}
            className="text-sm px-3 py-1 rounded-lg"
            style={{ color: 'var(--color-primary-brand)', border: '1px solid currentColor' }}
          >
            {showRetired ? 'Hide' : 'Show'}
          </button>
        </div>
        {showRetired && retiredPlants && (
          <div className="space-y-2">
            {retiredPlants.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>No retired plants</p>
            ) : retiredPlants.map((p: { id: string; name: string; retired_reason: string; retired_at: string }) => (
              <div key={p.id} className="p-3 rounded-xl opacity-60" style={{ background: 'var(--color-surface)' }}>
                <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{p.name}</p>
                <p className="text-xs" style={{ color: 'var(--color-muted-text)' }}>{p.retired_reason} · {new Date(p.retired_at).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
