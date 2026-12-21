import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';

export async function getClient() {
  const res = await fetch('/api/config');
  if (!res.ok) throw new Error('Configuration unavailable');
  const { url, anonKey } = await res.json();
  return createClient(url, anonKey);
}
