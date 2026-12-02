import { createClient, SupabaseClient } from '@supabase/supabase-js';

const MANUAL_URL: string = 'https://mlqutbmbipjrsfgbgeoa.supabase.co';
const MANUAL_KEY: string =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1scXV0Ym1iaXBqcnNmZ2JnZW9hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNzkxNDEsImV4cCI6MjExMTc1NTE0MX0.bMCb-YVzBWD8RpIr5vifRDDUNeCBwTxRLr5nPRfRIAU';

const clean = (val?: string): string => (val || '').replace(/['"]/g, '').trim();

const envUrl: string = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
const envKey: string = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const finalUrl: string = envUrl.startsWith('https://') ? envUrl : clean(MANUAL_URL);
const finalKey: string = envKey.length > 20 ? envKey : clean(MANUAL_KEY);

export const supabase: SupabaseClient = createClient(
  finalUrl.startsWith('https://') ? finalUrl : 'https://placeholder.supabase.co',
  finalKey || 'placeholder-key'
);