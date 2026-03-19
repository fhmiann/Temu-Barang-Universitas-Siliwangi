/* ═══════════════════════════════════════════════════════════
   TEMUBARANG UNSIL – Konfigurasi Supabase
═══════════════════════════════════════════════════════════ */

const SUPABASE_URL = "https://vjcbyeuvkwlaaxftmkqa.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZqY2J5ZXV2a3dsYWF4ZnRta3FhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4NDU1NjEsImV4cCI6MjA4OTQyMTU2MX0.Sc-W2_PGky-yEqXm0344RRUjrs334h2oSWfz_0B8LMs";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
);
