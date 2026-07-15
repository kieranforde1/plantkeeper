'use client';
import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const fetcher = (url: string) => fetch(url).then(r => r.json());

interface MoveRoomDialogProps {
  open: boolean;
  plantId: string;
  currentRoom: string | null;
  onClose: () => void;
  onMoved: () => void;
}

export function MoveRoomDialog({ open, plantId, currentRoom, onClose, onMoved }: MoveRoomDialogProps) {
  const { data: rooms } = useSWR<string[]>('/api/rooms', fetcher);

  const [room, setRoom] = useState(currentRoom ?? '');
  const [newRoom, setNewRoom] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setRoom(currentRoom ?? '');
      setNewRoom('');
    }
  }, [open, currentRoom]);

  async function handleSave() {
    const resolvedRoom = room === '__new' ? newRoom.trim() : room;
    setSaving(true);
    try {
      const res = await fetch(`/api/plants/${plantId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: resolvedRoom || null }),
      });
      if (!res.ok) return;
      onMoved();
    } finally {
      setSaving(false);
    }
  }

  const unchanged = (room === '__new' ? newRoom.trim() : room) === (currentRoom ?? '');

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move room</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Room</label>
            <select
              className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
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
                autoFocus
                placeholder="Room name"
                className="w-full mt-2 px-3 py-2 rounded-xl text-sm border outline-none"
                style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
                value={newRoom}
                onChange={e => setNewRoom(e.target.value)}
              />
            )}
          </div>

          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>Cancel</button>
            <button
              onClick={handleSave}
              disabled={saving || unchanged || (room === '__new' && !newRoom.trim())}
              className="flex-2 py-2.5 px-6 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
              style={{ background: 'var(--color-primary-brand)' }}
            >
              {saving ? 'Moving…' : 'Move plant'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
