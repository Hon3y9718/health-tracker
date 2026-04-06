import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type DailyLog = {
  id?: string
  log_date: string
  sleep: boolean
  fasting: boolean
  multivit: boolean
  b12: boolean
  vitd: boolean
  exercise: boolean
  no_oily_food: boolean
  weight_kg: number | null
  notes: string
  created_at?: string
  updated_at?: string
}
