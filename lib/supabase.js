import { createClient } from '@supabase/supabase-js';

const MANUAL_URL = 'https://mlqutbmbipjrsfgbgeoa.supabase.co';
const MANUAL_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1scXV0Ym1iaXBqcnNmZ2JnZW9hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNzkxNDEsImV4cCI6MjExMTc1NTE0MX0.bMCb-YVzBWD8RpIr5vifRDDUNeCBwTxRLr5nPRfRIAU';

const clean = (val) => (val || '').replace(/['"]/g, '').trim();

const envUrl = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
const envKey = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const finalUrl = envUrl.startsWith('https://') ? envUrl : clean(MANUAL_URL);
const finalKey = envKey.length > 20 ? envKey : clean(MANUAL_KEY);

export const supabase = createClient(
  finalUrl.startsWith('https://') ? finalUrl : 'https://placeholder.supabase.co',
  finalKey || 'placeholder-key'
);