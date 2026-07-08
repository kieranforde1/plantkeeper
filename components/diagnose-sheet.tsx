'use client';
import { useRef, useState } from 'react';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { compressForAI, uploadToStorage } from '@/lib/upload';

type Severity = 'low' | 'medium' | 'high';
type OverallHealth = 'healthy' | 'concerning' | 'critical' | 'unclear';

interface Issue {
  name: string;
  description: string;
  severity: Severity;
}

interface DiagnosisResult {
  overall: OverallHealth;
  summary: string;
  issues: Issue[];
  recommendations: string[];
}

interface DiagnoseSheetProps {
  plantId: string;
  plantName: string;
  commonName?: string | null;
  scientificName?: string | null;
  onClose: () => void;
  onSaved: () => void;
}

const OVERALL_CONFIG: Record<OverallHealth, { label: string; color: string; bg: string; icon: string }> = {
  healthy:    { label: 'Healthy',    color: '#7B9E87', bg: '#7B9E8720', icon: '✅' },
  concerning: { label: 'Concerning', color: '#E8A838', bg: '#E8A83820', icon: '⚠️' },
  critical:   { label: 'Critical',   color: '#E05C5C', bg: '#E05C5C20', icon: '🚨' },
  unclear:    { label: 'Unclear',    color: '#6B7280', bg: '#6B728020', icon: '❓' },
};

const SEVERITY_COLOR: Record<Severity, string> = {
  low:    '#E8A838',
  medium: '#E07838',
  high:   '#E05C5C',
};

export function DiagnoseSheet({ plantId, plantName, commonName, scientificName, onClose, onSaved }: DiagnoseSheetProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<'pick' | 'analysing' | 'result' | 'saving'>('pick');
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [symptoms, setSymptoms] = useState('');
  const isDesktop = useBreakpoint();

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setError(null);
    setPhase('analysing');

    try {
      const compressed = await compressForAI(file);
      const imageUrl = await uploadToStorage(compressed, `diagnose-${plantId}`);

      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl, plantName, commonName, scientificName, symptoms }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResult(data);
      setPhase('result');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setPhase('pick');
    }
  }

  async function handleSave() {
    if (!result) return;
    setPhase('saving');
    const notes = [
      `Health: ${result.overall}`,
      result.summary,
      result.issues.length ? `Issues: ${result.issues.map(i => i.name).join(', ')}` : '',
      result.recommendations.length ? `Recommendations: ${result.recommendations.join('; ')}` : '',
    ].filter(Boolean).join('\n');

    await fetch('/api/care-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plant_id: plantId, log_type: 'health_check', notes }),
    });
    onSaved();
  }

  const cfg = result ? OVERALL_CONFIG[result.overall] : null;

  const content = (
    <div className="space-y-4 p-2">
      {phase === 'pick' && (
        <>
          {error && (
            <p className="text-sm p-3 rounded-xl" style={{ background: '#E05C5C20', color: '#E05C5C' }}>{error}</p>
          )}
          <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>
            Take or upload a clear photo of your plant — leaves, stems, or any problem areas.
          </p>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>
              Anything you&apos;ve noticed? (optional)
            </label>
            <textarea
              value={symptoms}
              onChange={e => setSymptoms(e.target.value)}
              placeholder="e.g. yellowing leaves, brown spots, drooping since last week…"
              rows={3}
              className="w-full px-3 py-2 rounded-xl text-sm border outline-none resize-none"
              style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => cameraRef.current?.click()}
              className="py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2"
              style={{ background: 'var(--color-surface)', border: '1px solid #e5e7eb', color: 'var(--color-text)' }}
            >
              📷 Take photo
            </button>
            <button
              onClick={() => galleryRef.current?.click()}
              className="py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2"
              style={{ background: 'var(--color-surface)', border: '1px solid #e5e7eb', color: 'var(--color-text)' }}
            >
              🖼️ Choose from gallery
            </button>
          </div>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
          <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
          <button onClick={onClose} className="w-full py-2.5 rounded-xl text-sm font-medium" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>
            Cancel
          </button>
        </>
      )}

      {phase === 'analysing' && (
        <div className="text-center py-8 space-y-3">
          <div className="text-4xl animate-bounce">🔬</div>
          <p className="font-semibold" style={{ color: 'var(--color-text)' }}>Analysing your plant…</p>
          <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>This usually takes a few seconds</p>
        </div>
      )}

      {phase === 'result' && result && cfg && (
        <>
          <div className="p-4 rounded-2xl flex items-start gap-3" style={{ background: cfg.bg }}>
            <span className="text-2xl">{cfg.icon}</span>
            <div>
              <p className="font-semibold" style={{ color: cfg.color }}>{cfg.label}</p>
              <p className="text-sm mt-0.5" style={{ color: 'var(--color-text)' }}>{result.summary}</p>
            </div>
          </div>

          {result.issues.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--color-muted-text)' }}>Issues found</p>
              {result.issues.map((issue, i) => (
                <div key={i} className="p-3 rounded-xl" style={{ background: 'var(--color-surface)', borderLeft: `3px solid ${SEVERITY_COLOR[issue.severity]}` }}>
                  <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{issue.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted-text)' }}>{issue.description}</p>
                </div>
              ))}
            </div>
          )}

          {result.recommendations.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--color-muted-text)' }}>Recommendations</p>
              {result.recommendations.map((r, i) => (
                <div key={i} className="flex gap-2 text-sm" style={{ color: 'var(--color-text)' }}>
                  <span style={{ color: 'var(--color-primary-brand)' }}>→</span>
                  <span>{r}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>
              Dismiss
            </button>
            <button
              onClick={handleSave}
              className="flex-2 py-3 px-6 rounded-xl font-semibold text-white"
              style={{ background: 'var(--color-primary-brand)' }}
            >
              Save to care log
            </button>
          </div>
        </>
      )}

      {phase === 'saving' && (
        <div className="text-center py-8">
          <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>Saving…</p>
        </div>
      )}
    </div>
  );

  if (isDesktop) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>🔬 Diagnose plant</DialogTitle>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Sheet open onOpenChange={onClose}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[90vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>🔬 Diagnose plant</SheetTitle>
        </SheetHeader>
        {content}
      </SheetContent>
    </Sheet>
  );
}
