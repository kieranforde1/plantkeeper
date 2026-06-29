'use client';
import useSWR from 'swr';
import type { Settings } from '@/types/supabase';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export function useSettings() {
  return useSWR<Settings>('/api/settings', fetcher);
}
