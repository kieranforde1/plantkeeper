'use client';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import type { Settings } from '@/types/supabase';

export function useSettings() {
  return useSWR<Settings>('/api/settings', fetcher);
}
