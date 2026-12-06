// Connexion à Supabase. Les deux valeurs se trouvent dans Supabase > Project Settings > API.
// La clé « anon » est publique par conception : la sécurité repose sur les règles d'accès de schema.sql.
// Tant que ces champs sont vides, le site fonctionne en lecture seule et le dit aux utilisateurs.
var FD_CONFIG = {
  supabaseUrl: 'https://rfmpgojzsbycnbuzphcg.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJmbXBnb2p6c2J5Y25idXpwaGNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1MDIwMjMsImV4cCI6MjExMjA3ODAyM30.mJsD5evwCQR2noFaM1X3yt__LKUC15qDCCaenyCHj9Q'
};
