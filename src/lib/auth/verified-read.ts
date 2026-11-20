import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

/** Speculative reads use a verified subject and RLS; nothing escapes before live user verification. */
export async function readWithVerifiedUser<T>(
  client: SupabaseClient<Database>,
  read: (id: string) => Promise<T>,
  verify?: () => Promise<User | null>,
) {
  const start = performance.now();
  const claims = await client.auth.getClaims();
  const id = claims.error ? undefined : claims.data?.claims.sub;
  if (!id) return null;
  let authMs = 0, dbMs = 0;
  const verification = (async () => {
    try {
      const response = verify ? null : await client.auth.getUser();
      const user = verify ? await verify() : response?.error ? null : response?.data.user;
      return user?.id === id ? user : null;
    } catch { return null; }
    finally { authMs = performance.now() - start; }
  })();
  const reading = (async () => {
    const dbStart = performance.now();
    try { return { ok: true as const, data: await read(id) }; }
    catch (error) { return { ok: false as const, error }; }
    finally { dbMs = performance.now() - dbStart; }
  })();
  const [user, result] = await Promise.all([verification, reading]);
  if (!user) return null;
  if (!result.ok) throw result.error;
  return { user, data: result.data, authMs, dbMs };
}
