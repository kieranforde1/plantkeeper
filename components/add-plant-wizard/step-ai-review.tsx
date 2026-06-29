'use client';
import { useState, useEffect } from 'react';
import type { AIResult } from './index';

interface StepAIReviewProps {
  result: AIResult | null;
  onConfirm: (result: AIResult & { identified: true }) => void;
  onRetry: () => void;
  onSkip: () => void;
}

export function StepAIReview({ result, onConfirm, onRetry, onSkip }: StepAIReviewProps) {
  const [editedResult, setEditedResult] = useState<(AIResult & { identified: true }) | null>(null);

  useEffect(() => {
    if (result?.identified) {
      setEditedResult(result as AIResult & { identified: true });
    }
  }, [result]);

  if (!result) {
    return (
      <div className="text-center py-12 space-y-4">
        <div className="text-5xl animate-bounce">🔍</div>
        <p className="font-semibold" style={{ color: 'var(--color-text)' }}>Identifying your plant…</p>
        <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>This usually takes a few seconds</p>
      </div>
    );
  }

  if (!result.identified) {
    return (
      <div className="text-center py-8 space-y-4">
        <div className="text-5xl">🤷</div>
        <p className="font-semibold" style={{ color: 'var(--color-text)' }}>Couldn't identify plant</p>
        <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>{result.reason}</p>
        <div className="flex flex-col gap-3 mt-4">
          <button
            onClick={onRetry}
            className="w-full py-3 rounded-xl font-semibold text-white"
            style={{ background: 'var(--color-primary-brand)' }}
          >
            Try another photo
          </button>
          <button
            onClick={onSkip}
            className="w-full py-2.5 rounded-xl text-sm font-medium"
            style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}
          >
            Enter manually
          </button>
        </div>
      </div>
    );
  }

  if (!editedResult) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function update(key: string, value: any) {
    setEditedResult(prev => prev ? { ...prev, [key]: value } : null);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Review identification</h2>
        {editedResult.confidence === 'low' && (
          <span className="text-xs px-2 py-1 rounded-full" style={{ background: '#E8A83820', color: 'var(--color-due-soon)' }}>
            ⚠️ Low confidence
          </span>
        )}
      </div>

      {editedResult.confidence === 'low' && (
        <p className="text-sm p-3 rounded-xl" style={{ background: '#E8A83820', color: 'var(--color-due-soon)' }}>
          Low confidence — please double-check these details
        </p>
      )}

      <div className="space-y-3">
        <Field label="Common name" value={editedResult.common_name} onChange={v => update('common_name', v)} />
        <Field label="Scientific name" value={editedResult.scientific_name} onChange={v => update('scientific_name', v)} />
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Watering (days)" value={editedResult.watering_frequency_days} onChange={v => update('watering_frequency_days', v)} />
          <NumberField label="Feeding (days)" value={editedResult.feeding_frequency_days} onChange={v => update('feeding_frequency_days', v)} />
        </div>
        <Field label="Feed type" value={editedResult.feed_type} onChange={v => update('feed_type', v)} />
        <SelectField
          label="Light requirement"
          value={editedResult.light_requirement}
          options={['full sun', 'bright indirect', 'medium indirect', 'low light']}
          onChange={v => update('light_requirement', v)}
        />
        <SelectField
          label="Difficulty"
          value={editedResult.difficulty}
          options={['easy', 'moderate', 'expert']}
          onChange={v => update('difficulty', v)}
        />
        <SelectField
          label="Toxicity"
          value={editedResult.toxicity}
          options={['non-toxic', 'toxic to pets', 'toxic to pets and children']}
          onChange={v => update('toxicity', v)}
        />
        <Field label="Positioning notes" value={editedResult.positioning_notes} onChange={v => update('positioning_notes', v)} multiline />
        <Field label="Seasonal notes" value={editedResult.seasonal_notes} onChange={v => update('seasonal_notes', v)} multiline />
      </div>

      <div className="flex gap-3 pt-2">
        <button onClick={onRetry} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>
          Retry
        </button>
        <button
          onClick={() => onConfirm(editedResult)}
          className="flex-2 py-3 px-6 rounded-xl font-semibold text-white"
          style={{ background: 'var(--color-primary-brand)' }}
        >
          Looks good →
        </button>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, multiline }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean }) {
  const cls = "w-full px-3 py-2 rounded-xl text-sm border outline-none";
  const style = { background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' };
  return (
    <div>
      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>{label}</label>
      {multiline ? (
        <textarea className={cls} style={style} value={value} onChange={e => onChange(e.target.value)} rows={2} />
      ) : (
        <input type="text" className={cls} style={style} value={value} onChange={e => onChange(e.target.value)} />
      )}
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>{label}</label>
      <input
        type="number"
        className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
        style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
      />
    </div>
  );
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>{label}</label>
      <select
        className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
        style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb', color: 'var(--color-text)' }}
        value={value}
        onChange={e => onChange(e.target.value)}
      >
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
