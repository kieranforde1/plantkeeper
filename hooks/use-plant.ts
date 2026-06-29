'use client';
import useSWR from 'swr';
import type { Plant, CareLog, PlantPhoto, WateringGroup } from '@/types/supabase';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export interface PlantDetail extends Plant {
  watering_group: WateringGroup | null;
  care_logs: CareLog[];
  plant_photos: PlantPhoto[];
}

export function usePlant(id: string) {
  return useSWR<PlantDetail>(`/api/plants/${id}`, fetcher);
}
