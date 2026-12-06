// Compte et connexion par lien email (R9), partagés par l'accueil, les fiches et « Mon espace ».
(function (root) {
  var SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';
  var PENDING = 'fd-pending-action';
  var configured = !!(root.FD_CONFIG && FD_CONFIG.supabaseUrl && FD_CONFIG.supabaseAnonKey);
  var clientPromise = null;

  function client() {
    if (!configured) return Promise.resolve(null);
    if (!clientPromise) {
      clientPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = SDK;
        s.onload = function () { resolve(root.supabase.createClient(FD_CONFIG.supabaseUrl, FD_CONFIG.supabaseAnonKey)); };
        s.onerror = function () { reject(new Error('Impossible de charger le service de compte.')); };
        document.head.appendChild(s);
      });
    }
    return clientPromise;
  }

  function session() {
    return client().then(function (sb) {
      if (!sb) return null;
      return sb.auth.getSession().then(function (r) { return r.data.session; });
    });
  }

  // Action à reprendre après le clic sur le lien email (suivre une course, céder, chercher)
  function savePending(action) { try { localStorage.setItem(PENDING, JSON.stringify(action)); } catch (e) { /* stockage indisponible */ } }
  // Ne retire l'action que si elle concerne la page qui la demande (match)
  function takePending(match) {
    try {
      var raw = localStorage.getItem(PENDING);
      var a = raw ? JSON.parse(raw) : null;
      if (!a || (match && !match(a))) return null;
      localStorage.removeItem(PENDING);
      return a;
    } catch (e) { return null; }
  }

  // Envoie le lien de connexion ; l'action sera reprise au retour sur la page
  function signIn(email, action) {
    if (action) savePending(action);
    return client().then(function (sb) {
      return sb.auth.signInWithOtp({ email: email, options: { emailRedirectTo: location.href.split('#')[0] } });
    }).then(function (r) { if (r.error) throw r.error; });
  }

  function signOut() { return client().then(function (sb) { return sb && sb.auth.signOut(); }); }

  function rpc(name, args) {
    return client().then(function (sb) { return sb.rpc(name, args || {}); })
      .then(function (r) { if (r.error) throw new Error(r.error.message); return r.data; });
  }

  function follow(slugs, push) {
    return Promise.all([client(), session()]).then(function (x) {
      var sb = x[0], s = x[1];
      var rows = slugs.map(function (slug) { return { user_id: s.user.id, race_slug: slug, push: !!push }; });
      return sb.from('follows').upsert(rows);
    }).then(function (r) { if (r.error) throw new Error(r.error.message); });
  }

  root.FDAccount = {
    configured: configured, client: client, session: session, signIn: signIn, signOut: signOut,
    takePending: takePending, rpc: rpc, follow: follow
  };
})(this);
