import { createClient } from '@supabase/supabase-js'

// Reads your Supabase connection details from the .env file.
// (Vite only exposes variables that start with VITE_ to the app.)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // Helpful warning in the browser console if the keys aren't filled in yet.
  console.warn(
    'Supabase keys are missing. Add them to your .env file (see .env.example).'
  )
}

// The single shared connection to your database. Import this anywhere we need data.
export const supabase = createClient(supabaseUrl, supabaseAnonKey)
