// Generated types — regenerate with:
// npx supabase gen types typescript --project-id YOUR_PROJECT_ID > types/supabase.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      plants: {
        Row: {
          id: string
          name: string
          common_name: string | null
          scientific_name: string | null
          photo_url: string | null
          room: string | null
          pot_diameter_cm: number | null
          pot_type: string | null
          watering_group_id: string | null
          watering_frequency_days: number | null
          feeding_frequency_days: number | null
          feed_type: string | null
          light_requirement: string | null
          humidity_preference: string | null
          temperature_min_c: number | null
          temperature_max_c: number | null
          difficulty: string | null
          toxicity: string | null
          positioning_notes: string | null
          repotting_notes: string | null
          seasonal_notes: string | null
          common_problems: string[] | null
          last_watered_at: string | null
          last_fed_at: string | null
          last_repotted_at: string | null
          date_acquired: string | null
          identified_at: string | null
          identification_confidence: string | null
          notes: string | null
          is_retired: boolean
          retired_at: string | null
          retired_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['plants']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['plants']['Insert']>
      }
      watering_groups: {
        Row: {
          id: string
          name: string
          color: string
          schedule_days: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['watering_groups']['Row'], 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['watering_groups']['Insert']>
      }
      care_logs: {
        Row: {
          id: string
          plant_id: string
          log_type: string
          logged_at: string
          notes: string | null
          photo_url: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['care_logs']['Row'], 'id' | 'created_at'> & {
          id?: string
          created_at?: string
          logged_at?: string
        }
        Update: Partial<Database['public']['Tables']['care_logs']['Insert']>
      }
      plant_photos: {
        Row: {
          id: string
          plant_id: string
          url: string
          caption: string | null
          tags: string[] | null
          taken_at: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['plant_photos']['Row'], 'id' | 'created_at'> & {
          id?: string
          created_at?: string
          taken_at?: string
        }
        Update: Partial<Database['public']['Tables']['plant_photos']['Insert']>
      }
      settings: {
        Row: {
          id: number
          reminder_email: string | null
          reminder_hour: number
          reminder_tz: string
          room_light_levels: Json
          winter_mode: boolean
          snooze_until: string | null
          created_at: string
          updated_at: string
        }
        Insert: Partial<Database['public']['Tables']['settings']['Row']>
        Update: Partial<Database['public']['Tables']['settings']['Row']>
      }
    }
    Functions: {
      log_care_event: {
        Args: { p_plant_id: string; p_log_type: string; p_notes?: string; p_photo_url?: string }
        Returns: Database['public']['Tables']['care_logs']['Row']
      }
      undo_care_log: {
        Args: { p_log_id: string }
        Returns: void
      }
      water_group: {
        Args: { p_group_id: string }
        Returns: Database['public']['Tables']['care_logs']['Row'][]
      }
      rename_room: {
        Args: { p_old: string; p_new: string }
        Returns: number
      }
    }
  }
}

export type Plant = Database['public']['Tables']['plants']['Row']
export type WateringGroup = Database['public']['Tables']['watering_groups']['Row']
export type CareLog = Database['public']['Tables']['care_logs']['Row']
export type PlantPhoto = Database['public']['Tables']['plant_photos']['Row']
export type Settings = Database['public']['Tables']['settings']['Row']
