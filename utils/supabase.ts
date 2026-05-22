import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// IMPORTANT: Keep your real Supabase URL and Anon Key here
const supabaseUrl = 'https://bnrpjlfvejcdtujbhqbs.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJucnBqbGZ2ZWpjZHR1amJocWJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwMjk1NTUsImV4cCI6MjA5MzYwNTU1NX0.FLfjtpW-YbRLgh4OUOiseZ4q3iOs_wLxpyD8iPrjVo0';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage, // The 2KB limit is gone!
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});