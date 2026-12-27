'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { StepPhoto } from './step-photo';
import { StepAIReview } from './step-ai-review';
import { StepDetails } from './step-details';

export type AIResult = {
  identified: true;
  confidence: string;
  common_name: string;
  scientific_name: string;
  watering_frequency_days: number;
  feeding_frequency_days: number;
  feed_type: string;
  light_requirement: string;
  humidity_preference: string;
  temperature_min_c: number;
  temperature_max_c: number;
  difficulty: string;
  toxicity: string;
  positioning_notes: string;
  repotting_notes: string;
  seasonal_notes: string;
  common_problems: string[];
  watering_group_suggestion: string;
} | { identified: false; reason: string };

export default function AddPlantWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AIResult | null>(null);

  return (
    <div className="max-w-lg mx-auto p-4">
      {/* Progress dots */}
      <div className="flex justify-center gap-2 mb-6">
        {[1, 2, 3].map(s => (
          <div
            key={s}
            className="w-2.5 h-2.5 rounded-full transition-colors"
            style={{ background: s <= step ? 'var(--color-primary-brand)' : '#e5e7eb' }}
          />
        ))}
      </div>

      {step === 1 && (
        <StepPhoto
          onPhotoUploaded={(url) => { setPhotoUrl(url); }}
          onIdentify={async (url) => {
            setStep(2);
            try {
              const res = await fetch('/api/identify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageUrl: url }),
              });
              const data = await res.json();
              setAiResult(data);
            } catch {
              setAiResult({ identified: false, reason: 'Network error' });
            }
          }}
          onSkip={() => setStep(3)}
          photoUrl={photoUrl}
        />
      )}

      {step === 2 && (
        <StepAIReview
          result={aiResult}
          onConfirm={(result) => { setAiResult(result); setStep(3); }}
          onRetry={() => { setPhotoUrl(null); setAiResult(null); setStep(1); }}
          onSkip={() => { setAiResult(null); setStep(3); }}
        />
      )}

      {step === 3 && (
        <StepDetails
          photoUrl={photoUrl}
          aiResult={aiResult && aiResult.identified ? aiResult : null}
          onSave={async (plant) => {
            const res = await fetch('/api/plants', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(plant),
            });
            if (!res.ok) { toast.error('Failed to save plant'); return; }
            const data = await res.json();
            router.push(`/plants/${data.id}`);
          }}
          onBack={() => setStep(aiResult ? 2 : 1)}
        />
      )}
    </div>
  );
}
