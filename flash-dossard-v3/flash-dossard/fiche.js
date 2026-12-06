// Fiche d'une course : état de la revente à la date du jour, et bourse d'échange (R29 à R35).
(function () {
  var slug = document.body.getAttribute('data-slug');
  var r = FD_DATA.races.filter(function (x) { return x.slug === slug; })[0];
  if (!r) return;

  var el = document.getElementById('status');
  if (el) {
    var st = FD.status(r, new Date());
    el.textContent = st.label;
    el.className = 'pill pill-' + st.code;
  }

  var panel = document.getElementById('echange');
  if (!panel) return;
  var collects = panel.getAttribute('data-collects') === 'true';
  var err = document.getElementById('exError'), msg = document.getElementById('exMsg');
  function show(node, text) { node.textContent = text; node.hidden = false; }
  function clear() { err.hidden = true; msg.hidden = true; }
  var GO_SPACE = ' Suis l’avancement dans ton espace (Mon espace, en haut de la page).';

  if (!FDAccount.configured) {
    show(document.getElementById('exStats'), "La bourse d'échange n'est pas encore branchée : les formulaires n'enregistrent rien pour l'instant.");
  }

  // Compteurs publics
  if (FDAccount.configured) {
    FDAccount.rpc('exchange_stats').then(function (rows) {
      var mine = rows.filter(function (x) { return x.race_slug === slug; });
      if (!mine.length) return;
      show(document.getElementById('exStats'), mine.map(function (x) {
        return FD.km(Number(x.distance)) + ' : ' + x.offers_open + ' dossard' + (x.offers_open > 1 ? 's' : '') + ' déposé' + (x.offers_open > 1 ? 's' : '') +
          ', ' + x.buyers_waiting + ' coureur' + (x.buyers_waiting > 1 ? 's' : '') + ' dans la file';
      }).join(' · '));
    }).catch(function () {});
  }

  // Connecté : on masque les champs email
  var who = null;
  function applySession(s) {
    who = s;
    Array.prototype.forEach.call(panel.querySelectorAll('.ex-mail'), function (n) { n.hidden = !!s; if (n.tagName === 'INPUT') n.required = !s; });
    if (s) show(document.getElementById('exWho'), 'Connecté avec ' + s.user.email + '.');
  }
  FDAccount.session().then(applySession).catch(function () {});

  function act(a) {
    return a.type === 'offer'
      ? FDAccount.rpc('create_offer', { p_race: slug, p_distance: a.distance, p_paid: a.paid, p_price: a.price })
      : FDAccount.rpc('create_request', { p_race: slug, p_distance: a.distance });
  }
  function success(a) {
    show(msg, a.type === 'offer'
      ? 'Dossard déposé. S’il y a quelqu’un dans la file, il vient de recevoir la proposition ; sinon, elle partira au premier qui s’inscrit.' + GO_SPACE
      : 'Tu es dans la file. Tu recevras un email dès qu’un dossard t’est proposé.' + GO_SPACE);
  }

  function submit(form, type) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clear();
      var f = form.elements;
      var a = { type: type, race: slug, distance: Number(f.distance.value) };
      if (type === 'offer') {
        if (collects) { a.paid = 0; a.price = 0; }
        else {
          a.paid = Number(f.paid.value); a.price = Number(f.price.value);
          if (!(f.paid.value && f.price.value) || a.paid < 0 || a.price < 0) return show(err, 'Indique le prix payé et le prix demandé.');
          if (a.price > a.paid) return show(err, 'Le prix demandé ne peut pas dépasser le prix que tu as payé.');
        }
        if (!f.pledge.checked) return show(err, 'Coche l’engagement de transfert par l’outil officiel.');
      }
      if (!FDAccount.configured) return show(err, "La bourse d'échange n'est pas encore branchée : rien n'a été enregistré.");
      if (who) return act(a).then(function () { success(a); form.reset(); }).catch(function (x) { show(err, x.message); });
      var email = f.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show(err, 'Indique une adresse email valide.');
      FDAccount.signIn(email, a).then(function () {
        show(msg, 'On t’a envoyé un lien de connexion. Clique dessus depuis cet appareil : ta demande sera enregistrée automatiquement.');
      }).catch(function (x) { show(err, x.message); });
    });
  }
  submit(document.getElementById('sellForm'), 'offer');
  submit(document.getElementById('buyForm'), 'request');

  // Retour depuis le lien email
  if (FDAccount.configured) {
    FDAccount.session().then(function (s) {
      if (!s) return;
      var a = FDAccount.takePending(function (x) { return x.race === slug && (x.type === 'offer' || x.type === 'request'); });
      if (!a) return;
      return act(a).then(function () { success(a); panel.scrollIntoView(); });
    }).catch(function (x) { show(err, x.message); });
  }
})();
