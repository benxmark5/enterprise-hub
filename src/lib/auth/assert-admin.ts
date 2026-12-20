// src/lib/auth/assert-admin.ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function assertAdmin() {
  // 1. Next.js 15+ requires awaiting cookies()
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        // getAll + setAll are the modern, async-safe interface
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Called from a Server Component — safe to ignore.
            // Middleware handles cookie refresh in that case.
          }
        },
      },
    }
  );

   const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) throw new Error('Unauthorized: No session');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') throw new Error('Unauthorized: Not an admin');

  return user;
}