import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL: string = 'https://mlqutbmbipjrsfgbgeoa.supabase.co';
const SUPABASE_KEY: string =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1scXV0Ym1iaXBqcnNmZ2JnZW9hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNzkxNDEsImV4cCI6MjExMTc1NTE0MX0.bMCb-YVzBWD8RpIr5vifRDDUNeCBwTxRLr5nPRfRIAU';

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY);