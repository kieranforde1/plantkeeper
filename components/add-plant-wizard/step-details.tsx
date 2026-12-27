'use client';
import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import { parseScheduleDays } from '@/lib/schedule';
import { ScheduleFields } from '@/components/schedule-fields';
import type { AIResult } from './index';
import type { WateringGroup } from '@/types/supabase';

interface StepDetailsProps {
  photoUrl: string | null;
  aiResult: (AIResult & { identified: true }) | null;
  onSave: (plant: Record<string, unknown>) => Promise<void>;
  onBack: () => void;
}

export function StepDetails({ photoUrl, aiResult, onSave, onBack }: StepDetailsProps) {
  const { data: rooms } = useSWR<string[]>('/api/rooms', fetcher);
  const { data: groups } = useSWR<WateringGroup[]>('/api/groups', fetcher);

  const [name, setName] = useState('');
  const [room, setRoom] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [potDiameter, setPotDiameter] = useState('');
  const [potType, setPotType] = useState('');
  const [dateAcquired, setDateAcquired] = useState('');
  const [notes, setNotes] = useState('');
  const [groupId, setGroupId] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [waterDays, setWaterDays] = useState(aiResult?.watering_frequency_days?.toString() ?? '');
  const [feedDays, setFeedDays] = useState(aiResult?.feeding_frequency_days?.toString() ?? '');
  const [saving, setSaving] = useState(false);

  const parsedWaterDays = parseScheduleDays(waterDays);
  const parsedFeedDays = parseScheduleDays(feedDays);
  const scheduleInvalid = parsedWaterDays === undefined || parsedFeedDays === undefined;

  // Choosing a group fills in its interval, unless a watering interval is already set.
  function handleGroupChange(id: string) {
    setGroupId(id);
    const group = groups?.find(g => g.id === id);
    if (waterDays.trim()) return;
    if (group) setWaterDays(group.schedule_days.toString());
    else if (id === 'new') setWaterDays('7');
  }

  useEffect(() => {
    if (groups && aiResult) {
      const freq = aiResult.watering_frequency_days;
      const match = groups.find(g => Math.abs(g.schedule_days - freq) <= 1);
      if (match) {
        setGroupId(match.id);
      } else {
        setGroupId('new');
        setNewGroupName(aiResult.watering_group_suggestion ?? 'Weekly');
      }
    } else if (groups?.length === 0) {
      setGroupId('new');
      setNewGroupName('Weekly');
      setWaterDays(days => days || '7');
    }
  }, [groups, aiResult]);

  async function handleSave() {
    if (!name.trim() || scheduleInvalid) return;
    setSaving(true);
    try {
      let resolvedGroupId = groupId;
      if (groupId === 'new' && newGroupName) {
        const res = await fetch('/api/groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newGroupName,
            schedule_days: parsedWaterDays ?? 7,
            color: '#7B9E87',
          }),
        });
        if (!res.ok) throw new Error('Failed to create watering group');
        const grp = await res.json();
        resolvedGroupId = grp.id;
      }

      const plant: Record<string, unknown> = {
        name: name.trim(),
        photo_url: photoUrl,
        room: newRoom || room || null,
        pot_diameter_cm: potDiameter ? Number(potDiameter) : null,
        pot_type: potType || null,
        date_acquired: dateAcquired || null,
        notes: notes || null,
        watering_frequency_days: parsedWaterDays,
        feeding_frequency_days: parsedFeedDays,
        watering_group_id: resolvedGroupId && resolvedGroupId !== 'none' ? resolvedGroupId : null,
      };

      if (aiResult) {
        Object.assign(plant, {
          common_name: aiResult.common_name,
          scientific_name: aiResult.scientific_name,
          feed_type: aiResult.feed_type,
          light_requirement: aiResult.light_requirement,
          humidity_preference: aiResult.humidity_preference,
          temperature_min_c: aiResult.temperature_min_c,
          temperature_max_c: aiResult.temperature_max_c,
          difficulty: aiResult.difficulty,
          toxicity: aiResult.toxicity,
          positioning_notes: aiResult.positioning_notes,
          repotting_notes: aiResult.repotting_notes,
          seasonal_notes: aiResult.seasonal_notes,
          common_problems: aiResult.common_problems,
          identified_at: new Date().toISOString(),
          identification_confidence: aiResult.confidence,
        });
      }

      await onSave(plant);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Your plant details</h2>

      <div>
        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Nickname *</label>
        <input
          type="text"
          placeholder="e.g. Corner Fern"
          className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
          style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
          value={name}
          onChange={e => setName(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Room</label>
        <select
          className="w-full px-3 py-2 rounded-xl text-sm border outline-none mb-2"
          style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
          value={room}
          onChange={e => setRoom(e.target.value)}
        >
          <option value="">No room</option>
          {rooms?.map(r => <option key={r} value={r}>{r}</option>)}
          <option value="__new">+ Add new room</option>
        </select>
        {room === '__new' && (
          <input
            type="text"
            placeholder="Room name"
            className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
            style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
            value={newRoom}
            onChange={e => setNewRoom(e.target.value)}
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Pot diameter (cm)</label>
          <input
            type="number"
            className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
            style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
            value={potDiameter}
            onChange={e => setPotDiameter(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Pot type</label>
          <select
            className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
            style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
            value={potType}
            onChange={e => setPotType(e.target.value)}
          >
            <option value="">Select…</option>
            <option>terracotta</option>
            <option>plastic</option>
            <option>ceramic</option>
            <option>self-watering</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Watering group</label>
        <select
          className="w-full px-3 py-2 rounded-xl text-sm border outline-none mb-2"
          style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
          value={groupId}
          onChange={e => handleGroupChange(e.target.value)}
        >
          <option value="none">No group</option>
          {groups?.map(g => <option key={g.id} value={g.id}>{g.name} (every {g.schedule_days}d)</option>)}
          <option value="new">+ Create new group</option>
        </select>
        {groupId === 'new' && (
          <input
            type="text"
            placeholder="Group name"
            className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
            style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
            value={newGroupName}
            onChange={e => setNewGroupName(e.target.value)}
          />
        )}
      </div>

      <ScheduleFields
        idPrefix="new"
        waterDays={waterDays}
        feedDays={feedDays}
        onWaterDaysChange={setWaterDays}
        onFeedDaysChange={setFeedDays}
      />

      <div>
        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Date acquired</label>
        <input
          type="date"
          className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
          style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
          value={dateAcquired}
          onChange={e => setDateAcquired(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Notes</label>
        <textarea
          className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
          style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
          rows={3}
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Any notes about this plant…"
        />
      </div>

      <div className="flex gap-3 pt-2">
        <button onClick={onBack} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>
          Back
        </button>
        <button
          onClick={handleSave}
          disabled={!name.trim() || scheduleInvalid || saving}
          className="flex-2 py-3 px-6 rounded-xl font-semibold text-white disabled:opacity-40"
          style={{ background: 'var(--color-primary-brand)' }}
        >
          {saving ? 'Saving…' : 'Save Plant'}
        </button>
      </div>
    </div>
  );
}
