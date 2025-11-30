import { createBrowserClient } from '@supabase/ssr'

// Cria um cliente que usa Cookies automaticamente (Browser Client)
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)