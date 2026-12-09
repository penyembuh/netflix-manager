import { createClient } from '@supabase/supabase-js';
import { AppData } from './types';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://wcrcixojobrspnxklkop.supabase.co';

const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_isuzAC2AV0bcrs4xjPBWPg_ILIh-8ot';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export interface CloudStoreRow {
  user_id: string;
  data: AppData;
  updated_at: string;
}

export async function fetchCloudData(userId: string): Promise<AppData | null> {
  const { data, error } = await supabase
    .from('netman_store')
    .select('data')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data?.data) return null;

  const parsed = data.data as Partial<AppData>;
  if (Array.isArray(parsed.accounts) && Array.isArray(parsed.customers)) {
    return {
      accounts: parsed.accounts,
      customers: parsed.customers,
    };
  }
  return null;
}

export async function saveCloudData(
  userId: string,
  appData: AppData
): Promise<void> {
  const { error } = await supabase.from('netman_store').upsert(
    {
      user_id: userId,
      data: appData,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) throw error;
}
