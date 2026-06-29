'use client';
import { useState } from 'react';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const TYPE_LABELS: Record<string, string> = {
  watered: '💧 Log watering',
  fed: '🌱 Log feeding',
  repotted: '🪴 Log repotting',
  note: '📝 Add note',
};

interface QuickLogSheetProps {
  logType: string;
  onConfirm: (notes?: string) => void;
  onClose: () => void;
}

export function QuickLogSheet({ logType, onConfirm, onClose }: QuickLogSheetProps) {
  const [notes, setNotes] = useState('');
  const isDesktop = useBreakpoint();

  const content = (
    <div className="space-y-4 p-2">
      <textarea
        className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
        style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
        rows={3}
        placeholder="Notes (optional)"
        value={notes}
        onChange={e => setNotes(e.target.value)}
      />
      <div className="flex gap-3">
        <button
          onClick={onClose}
          className="flex-1 py-2.5 rounded-xl text-sm font-medium"
          style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}
        >
          Cancel
        </button>
        <button
          onClick={() => onConfirm(notes || undefined)}
          className="flex-2 py-3 px-6 rounded-xl font-semibold text-white"
          style={{ background: 'var(--color-primary-brand)' }}
        >
          Confirm
        </button>
      </div>
    </div>
  );

  if (isDesktop) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{TYPE_LABELS[logType] ?? 'Log event'}</DialogTitle>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Sheet open onOpenChange={onClose}>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <SheetHeader>
          <SheetTitle>{TYPE_LABELS[logType] ?? 'Log event'}</SheetTitle>
        </SheetHeader>
        {content}
      </SheetContent>
    </Sheet>
  );
}
