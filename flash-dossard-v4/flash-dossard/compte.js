// « Mon espace » : échanges en cours (accepter, refuser, confirmer, retirer, signaler) et alertes.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var races = {};
  FD_DATA.races.forEach(function (r) { races[r.slug] = r; });
  var euros = function (p) { return Number(p).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }); };
  var when = function (iso) { var d = new Date(iso); return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };

  if (!FDAccount.configured) { $('offline').hidden = false; return; }

  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('loginMail').value.trim();
    $('loginError').hidden = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $('loginError').textContent = 'Indique une adresse email valide.'; $('loginError').hidden = false; return; }
    FDAccount.signIn(email, null).then(function () {
      $('loginForm').hidden = true;
      $('loginMsg').textContent = 'Lien envoyé. Ouvre-le depuis cet appareil pour accéder à ton espace.';
      $('loginMsg').hidden = false;
    }).catch(function (x) { $('loginError').textContent = x.message; $('loginError').hidden = false; });
  });

  $('logout').addEventListener('click', function () { FDAccount.signOut().then(function () { location.reload(); }); });

  // Ce que voit l'utilisateur pour chaque état (R32 à R35)
  function describe(x) {
    var race = races[x.race_slug] || { name: x.race_slug, exchange: {} };
    var collects = race.exchange && race.exchange.organizerCollects;
    var price = collects ? 'tarif de l’organisateur' : euros(x.price || 0);
    var line = '', actions = [], detail = '';
    if (x.kind === 'offer') {
      line = {
        open: 'Déposé, en attente d’un acheteur',
        proposed: 'Proposé à un acheteur, réponse avant le ' + (x.proposed_at ? when(new Date(new Date(x.proposed_at).getTime() + 864e5).toISOString()) : ''),
        matched: 'Accord conclu : lance le transfert',
        done: 'Terminé : l’acheteur a confirmé',
        cancelled: 'Retiré',
        closed: 'Fermé : date limite de transfert passée'
      }[x.status];
      if (x.status === 'open' || x.status === 'proposed') actions.push(['cancel_offer', 'Retirer mon dossard']);
    } else {
      line = {
        waiting: 'Dans la file',
        proposed: 'Un dossard t’est proposé (' + price + ') : réponds avant le ' + (x.proposed_at ? when(new Date(new Date(x.proposed_at).getTime() + 864e5).toISOString()) : ''),
        matched: 'Accord conclu : le vendeur lance le transfert',
        done: 'Terminé',
        cancelled: 'Sorti de la file',
        expired: 'Proposition expirée : tu as quitté la file',
        closed: 'Fermé : date limite de transfert passée'
      }[x.status];
      if (x.status === 'proposed') { actions.push(['accept_offer', 'Accepter']); actions.push(['decline_offer', 'Refuser']); }
      if (x.status === 'waiting') actions.push(['cancel_request', 'Quitter la file']);
      if (x.status === 'matched') actions.push(['confirm_received', 'L’inscription est à mon nom']);
    }
    if (x.status === 'matched' || x.status === 'done') {
      detail = '<p>' + (x.kind === 'offer' ? 'Acheteur' : 'Vendeur') + ' : <strong>' + esc(x.other_email) + '</strong></p>';
      if (x.status === 'matched' && race.exchange) {
        detail += '<p>' + esc(race.exchange.procedure) + ' <a href="' + esc(race.url) + '" target="_blank" rel="noopener">Site officiel</a></p>' +
          '<p>' + (collects ? 'L’organisateur encaisse l’acheteur et rembourse le vendeur : aucun argent entre vous.'
            : 'Paiement de ' + euros(x.price) + ' hors du site, seulement après la confirmation de l’organisateur au nom de l’acheteur.') + '</p>';
      }
      actions.push(['report', 'Signaler un problème']);
    }
    return '<article class="ex-item" data-kind="' + x.kind + '" data-id="' + x.id + '" data-offer="' + (x.offer_id || '') + '">' +
      '<h3>' + esc(race.name) + ' · ' + esc(FD.km(Number(x.distance))) + (x.kind === 'offer' ? ' · je cède' : ' · je cherche') + '</h3>' +
      '<p class="ex-state">' + esc(line || x.status) + '</p>' + detail +
      '<div class="cta-row">' + actions.map(function (a) { return '<button type="button" class="' + (a[0] === 'accept_offer' || a[0] === 'confirm_received' ? 'btn' : 'btn-ghost') + '" data-action="' + a[0] + '">' + esc(a[1]) + '</button>'; }).join('') + '</div>' +
      '<form class="report" hidden><label>Que s’est-il passé ?<textarea maxlength="500" required></textarea></label><button type="submit" class="btn-ghost">Envoyer le signalement</button></form>' +
      '</article>';
  }

  function loadExchanges() {
    return FDAccount.rpc('my_exchanges').then(function (rows) {
      $('exList').innerHTML = rows.length ? rows.map(describe).join('')
        : '<p>Aucun échange pour l’instant. Les courses ouvertes à l’échange entre coureurs ont un encadré « Bourse d’échange » sur leur fiche.</p>';
    });
  }

  function loadFollows(sb) {
    return sb.from('follows').select('race_slug, push').then(function (r) {
      if (r.error) throw new Error(r.error.message);
      $('followList').innerHTML = r.data.length ? r.data.map(function (f) {
        var race = races[f.race_slug] || { name: f.race_slug, mech: 'inconnu' };
        return '<article class="ex-item"><h3>' + esc(race.name) + '</h3><p class="ex-state">Alerte : ' + esc((FD.MECH[race.mech] || FD.MECH.inconnu).alert) + '</p>' +
          '<div class="cta-row"><button type="button" class="btn-ghost" data-unfollow="' + esc(f.race_slug) + '">Ne plus suivre</button></div></article>';
      }).join('') : '<p>Tu ne suis aucune course. <a href="index.html#alertes">Créer une alerte</a></p>';
    });
  }

  $('exList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-action]');
    if (!b) return;
    var item = b.closest('.ex-item'), action = b.getAttribute('data-action');
    if (action === 'report') { item.querySelector('.report').hidden = false; return; }
    var args = action === 'cancel_request' ? { p_request: Number(item.getAttribute('data-id')) } : { p_offer: Number(item.getAttribute('data-offer')) };
    b.disabled = true;
    FDAccount.rpc(action, args).then(loadExchanges).catch(function (x) { $('exError').textContent = x.message; $('exError').hidden = false; b.disabled = false; });
  });
  $('exList').addEventListener('submit', function (e) {
    e.preventDefault();
    var item = e.target.closest('.ex-item'), text = e.target.querySelector('textarea').value.trim();
    if (!text) return;
    FDAccount.rpc('report_exchange', { p_offer: Number(item.getAttribute('data-offer')), p_reason: text }).then(function () {
      e.target.outerHTML = '<p class="note">Signalement envoyé. On revient vers toi par email.</p>';
    }).catch(function (x) { $('exError').textContent = x.message; $('exError').hidden = false; });
  });

  Promise.all([FDAccount.client(), FDAccount.session()]).then(function (x) {
    var sb = x[0], s = x[1];
    if (!s) { $('login').hidden = false; return; }
    $('who').textContent = 'Connecté avec ' + s.user.email + '.';
    $('exchanges').hidden = false; $('follows').hidden = false; $('logoutRow').hidden = false;
    $('followList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-unfollow]');
      if (!b) return;
      sb.from('follows').delete().eq('race_slug', b.getAttribute('data-unfollow')).then(function () { loadFollows(sb); });
    });
    return Promise.all([loadExchanges(), loadFollows(sb)]);
  }).catch(function (x) { $('exError').textContent = x.message; $('exError').hidden = false; $('exchanges').hidden = false; });
})();
