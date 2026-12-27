'use client';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScheduleFields } from '@/components/schedule-fields';
import { parseScheduleDays } from '@/lib/schedule';

interface ScheduleDialogProps {
  open: boolean;
  plantId: string;
  currentWaterDays: number | null;
  currentFeedDays: number | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ScheduleDialog({ open, plantId, currentWaterDays, currentFeedDays, onClose, onSaved }: ScheduleDialogProps) {
  const [waterDays, setWaterDays] = useState('');
  const [feedDays, setFeedDays] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setWaterDays(currentWaterDays?.toString() ?? '');
      setFeedDays(currentFeedDays?.toString() ?? '');
    }
  }, [open, currentWaterDays, currentFeedDays]);

  const water = parseScheduleDays(waterDays);
  const feed = parseScheduleDays(feedDays);
  const invalid = water === undefined || feed === undefined;
  const unchanged = water === currentWaterDays && feed === currentFeedDays;

  async function handleSave() {
    if (invalid) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/plants/${plantId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ watering_frequency_days: water, feeding_frequency_days: feed }),
      });
      if (!res.ok) throw new Error('Failed to save schedule');
      toast.success('Schedule saved');
      onSaved();
    } catch {
      toast.error('Failed to save schedule');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit schedule</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <ScheduleFields
            idPrefix="edit"
            waterDays={waterDays}
            feedDays={feedDays}
            onWaterDaysChange={setWaterDays}
            onFeedDaysChange={setFeedDays}
          />
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>Cancel</button>
            <button
              onClick={handleSave}
              disabled={saving || invalid || unchanged}
              className="flex-2 py-2.5 px-6 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
              style={{ background: 'var(--color-primary-brand)' }}
            >
              {saving ? 'Saving…' : 'Save schedule'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
