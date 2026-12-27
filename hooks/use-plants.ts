'use client';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import type { Plant, WateringGroup } from '@/types/supabase';

export interface PlantWithGroup extends Plant {
  watering_group: WateringGroup | null;
}

export function usePlants() {
  return useSWR<PlantWithGroup[]>('/api/plants', fetcher);
}
