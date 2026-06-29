'use client';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface RetirePlantDialogProps {
  open: boolean;
  plantId: string;
  onClose: () => void;
  onRetired: () => void;
}

export function RetirePlantDialog({ open, plantId, onClose, onRetired }: RetirePlantDialogProps) {
  const [reason, setReason] = useState<'died' | 'rehomed' | 'other' | ''>('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleRetire() {
    if (!reason) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/plants/${plantId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          is_retired: true,
          retired_at: new Date().toISOString(),
          retired_reason: reason,
          notes,
        }),
      });
      if (!res.ok) return;
      onRetired();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Retire plant</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>
            Retiring preserves the plant's care history but removes it from your dashboard.
          </p>

          <div className="space-y-2">
            {(['died', 'rehomed', 'other'] as const).map(r => (
              <label key={r} className="flex items-center gap-3 p-3 rounded-xl cursor-pointer" style={{ background: reason === r ? '#7B9E8720' : 'var(--color-surface)', border: '1px solid', borderColor: reason === r ? 'var(--color-primary-brand)' : '#e5e7eb' }}>
                <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="sr-only" />
                <div>
                  <p className="text-sm font-medium capitalize" style={{ color: 'var(--color-text)' }}>{r === 'died' ? '😢 Died' : r === 'rehomed' ? '🏡 Rehomed' : '📦 Other'}</p>
                </div>
              </label>
            ))}
          </div>

          <textarea
            className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
            style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
            rows={2}
            placeholder="Notes (optional)"
            value={notes}
            onChange={e => setNotes(e.target.value)}
          />

          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>Cancel</button>
            <button
              onClick={handleRetire}
              disabled={!reason || saving}
              className="flex-2 py-2.5 px-6 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
              style={{ background: 'var(--color-overdue)' }}
            >
              {saving ? 'Retiring…' : 'Retire plant'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
