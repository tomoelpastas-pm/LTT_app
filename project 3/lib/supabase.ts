import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

const supabaseUrl = Constants.expoConfig?.extra?.EXPO_PUBLIC_SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = Constants.expoConfig?.extra?.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type LessonType = 'Electronic drums' | 'Training pad' | 'Acoustic drums' | 'Teacher';

export interface Lesson {
  id: string;
  lesson_type: LessonType;
  start_time: string;
  end_time: string | null;
  created_at: string;
}

export interface Goal {
  id: string;
  yearly_hours_goal: number;
  created_at: string;
  updated_at: string;
}
