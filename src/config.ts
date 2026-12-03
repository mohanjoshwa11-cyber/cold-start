// Supabase project for sync. The publishable (anon) key is meant to ship in apps:
// row level security limits every user to their own rows.
export const SUPABASE_URL = 'https://ayyldqjsaotqvpvmsakz.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_nCzca-fk1Y1c2VzKohvI-A_K6q_BrPk';
export const syncConfigured = !!(SUPABASE_URL && SUPABASE_KEY);
