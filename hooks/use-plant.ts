'use client';
import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import type { Plant, CareLog, PlantPhoto, WateringGroup } from '@/types/supabase';

export interface PlantDetail extends Plant {
  watering_group: WateringGroup | null;
  care_logs: CareLog[];
  plant_photos: PlantPhoto[];
}

export function usePlant(id: string) {
  return useSWR<PlantDetail>(`/api/plants/${id}`, fetcher);
}
