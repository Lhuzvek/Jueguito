import { createClient } from '@supabase/supabase-js';
import { getSupabasePublicConfig, getSupabaseServerConfig } from './config';

export function createSupabaseAdminClient() {
  const config = getSupabaseServerConfig();
  return createClient(config.url, config.serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function authenticateRequest(request: Request): Promise<string> {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) throw new Error('UNAUTHORIZED');
  const config = getSupabasePublicConfig();
  if (!config) throw new Error('SUPABASE_NOT_CONFIGURED');
  const client = createClient(config.url, config.publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new Error('UNAUTHORIZED');
  return data.user.id;
}
