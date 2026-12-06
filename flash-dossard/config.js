// Connexion à Supabase. Les deux valeurs se trouvent dans Supabase > Project Settings > API.
// La clé « anon » est publique par conception : la sécurité repose sur les règles d'accès de schema.sql.
// Tant que ces champs sont vides, le site fonctionne en lecture seule et le dit aux utilisateurs.
var FD_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: ''
};
