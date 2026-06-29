'use client';
import useSWR from 'swr';
import type { Plant, WateringGroup } from '@/types/supabase';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export interface PlantWithGroup extends Plant {
  watering_group: WateringGroup | null;
}

export function usePlants() {
  return useSWR<PlantWithGroup[]>('/api/plants', fetcher);
}
