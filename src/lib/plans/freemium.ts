import {cache} from 'react';
import {createSupabaseServerClient} from '@/lib/supabase/server';

export const currentFreemium = cache(async (): Promise<boolean> => {
  if (process.env.WELDOO_FREEMIUM_V29_ENABLED !== 'true') return false;
  const db = await createSupabaseServerClient();
  const {data,error} = await db.rpc('is_freemium_v29');
  if (error || typeof data !== 'boolean') throw new Error('Could not verify the account plan.');
  return data;
});

export async function premiumResponse() {
  try {
    if (!await currentFreemium()) return null;
  } catch {
    return Response.json({status:'error',message:'Could not verify your plan. Please try again.'},
      {status:503,headers:{'Cache-Control':'private, no-store'}});
  }
  return Response.json({status:'error',code:'premium_required',message:'Upgrade to Premium to use this feature.'},
    {status:403,headers:{'Cache-Control':'private, no-store'}});
}
