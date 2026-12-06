(function () {
  var D = FD_DATA, M = FD.MECH;
  var SKIES = ['#F2A65A', '#F28B6B', '#9CC9E8', '#F5C26B', '#E9A3B8', '#B9D98C'];
  var TYPES = [['all', 'Toutes'], ['Route', 'Route'], ['Trail', 'Trail']];
  var MECHS = [['all', 'Toute revente'], ['bourse', 'Bourse'], ['attente', "Liste d'attente"], ['transfert', 'Transfert'], ['inconnu', 'À confirmer'], ['echange', 'Échange entre coureurs']];
  var DISTS = [['all', 'Toutes distances'], ['s', '< 15 km'], ['m', '15 à 30 km'], ['l', '30 km et +']];
  var SORTS = [['date', 'Par date'], ['size', 'Par taille']];
  var state = { q: '', type: 'all', mech: 'all', dist: 'all', sort: 'date' };

  var now = new Date();
  var races = D.races.filter(function (r) { return !FD.isPast(r, now); });

  var norm = function (t) { return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function fitsDist(ds) {
    if (state.dist === 'all') return true;
    return ds.some(function (x) { return (state.dist === 's' && x < 15) || (state.dist === 'm' && x >= 15 && x < 30) || (state.dist === 'l' && x >= 30); });
  }

  // Illustrations
  var runner = function (x, y, s, c) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" stroke="' + c + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="4" cy="-30" r="5" fill="' + c + '" stroke="none"/><path d="M2 -22 L-2 -6"/><path d="M1 -19 L9 -13 L15 -18"/><path d="M1 -19 L-7 -14 L-11 -6"/><path d="M-2 -6 L8 2 L6 13"/><path d="M-2 -6 L-8 4 L-16 6"/></g>'; };
  var svg = function (inner) { return '<svg aria-hidden="true" viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice">' + inner + '</svg>'; };
  function scene(r, i) {
    if (r.type === 'Trail') {
      var sky = SKIES[i % SKIES.length];
      return svg('<rect width="300" height="150" fill="' + sky + '"/><circle cx="232" cy="52" r="26" fill="#FFE7A8"/><path d="M0 100 L60 55 L110 85 L170 35 L230 80 L300 50 V150 H0 Z" fill="#6B4F7A"/><path d="M0 120 L80 90 L150 112 L220 88 L300 105 V150 H0 Z" fill="#2F4A3A"/><path d="M60 150 Q120 128 170 112 T250 96" stroke="#E9D9B0" stroke-width="5" fill="none" stroke-linecap="round"/>' + runner(190, 86, 0.9, '#12140F'));
    }
    return svg('<rect width="300" height="150" fill="#8EC5FF"/><circle cx="60" cy="40" r="20" fill="#FFF0B8"/><g fill="#3D5A80"><rect x="0" y="62" width="30" height="50"/><rect x="34" y="42" width="22" height="70"/><rect x="60" y="72" width="40" height="40"/><rect x="104" y="52" width="26" height="60"/><rect x="134" y="30" width="44" height="82"/><rect x="182" y="66" width="30" height="46"/><rect x="216" y="46" width="38" height="66"/><rect x="258" y="58" width="42" height="54"/></g><rect y="110" width="300" height="40" fill="#2B2D30"/><path d="M0 132 H300" stroke="#F4F4EE" stroke-width="3" stroke-dasharray="16 12"/>' + runner(150, 99, 0.9, '#D7FF3A'));
  }

  function dateBadge(r) {
    var d = FD.parse(r.date);
    if (r.approx) return '<span class="date approx"><b>' + FD.MONTHS[d.getUTCMonth()] + '</b><small>' + d.getUTCFullYear() + '</small></span>';
    return '<span class="date"><b>' + d.getUTCDate() + '</b><small>' + FD.MONTHS[d.getUTCMonth()] + '</small></span>';
  }

  function card(r, i) {
    var st = FD.status(r, now), m = M[r.mech];
    return '<article class="card">' +
      '<div class="card-img">' + scene(r, i) + dateBadge(r) + '<span class="type">' + esc(r.type) + '</span></div>' +
      '<div class="card-body">' +
        '<h3><a href="courses/' + r.slug + '/index.html">' + esc(r.name) + '</a></h3>' +
        '<p>' + esc(r.city) + ' (' + esc(r.dept) + ') · ' + esc(FD.editionLabel(r)) + '</p>' +
        '<div class="dists">' + r.dist.map(function (x) { return '<span>' + esc(FD.km(x)) + '</span>'; }).join('') + '</div>' +
        '<dl class="facts">' +
          '<div><dt>Revente</dt><dd>' + esc(m.label) + ' <span class="pill pill-' + st.code + '">' + esc(st.label) + '</span></dd></div>' +
          '<div><dt>Alerte</dt><dd>' + esc(m.alert) + '</dd></div>' +
          (r.exchange ? '<div><dt>Échange</dt><dd><a href="courses/' + r.slug + '/index.html#echange">Céder ou chercher un dossard</a></dd></div>' : '') +
        '</dl>' +
        '<div class="card-foot">' +
          '<a class="btn-ghost" href="courses/' + r.slug + '/index.html">Voir la fiche</a>' +
          '<a class="btn" href="#alertes" data-follow="' + r.slug + '">Suivre</a>' +
        '</div>' +
      '</div></article>';
  }

  function chip(label, on, onClick) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip' + (on ? ' on' : ''); b.textContent = label;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.addEventListener('click', onClick);
    return b;
  }
  function group(box, items, keyName) {
    items.forEach(function (it) {
      box.appendChild(chip(it[1], state[keyName] === it[0], function () { state[keyName] = it[0]; update(); }));
    });
  }
  function sep(box) { var s = document.createElement('span'); s.className = 'sep'; s.setAttribute('aria-hidden', 'true'); box.appendChild(s); }
  function renderFilters() {
    var box = document.getElementById('filters');
    box.innerHTML = '';
    group(box, TYPES, 'type'); sep(box);
    group(box, MECHS, 'mech'); sep(box);
    group(box, DISTS, 'dist'); sep(box);
    group(box, SORTS, 'sort');
  }

  function update() {
    var q = norm(state.q);
    var list = races.filter(function (r) {
      return (state.type === 'all' || r.type === state.type) &&
        (state.mech === 'all' || r.mech === state.mech || (state.mech === 'echange' && r.exchange)) &&
        fitsDist(r.dist) &&
        (!q || norm(r.name + ' ' + r.city + ' ' + r.dept + ' ' + FD.REGIONS[r.region].name).indexOf(q) !== -1);
    }).sort(function (a, b) {
      return state.sort === 'size' ? b.participants - a.participants : FD.parse(a.date) - FD.parse(b.date);
    });
    document.getElementById('grid').innerHTML = list.map(function (r) { return card(r, races.indexOf(r)); }).join('');
    document.getElementById('empty').hidden = list.length > 0;
    document.getElementById('countLabel').textContent = list.length + (list.length > 1 ? ' courses' : ' course') + (state.sort === 'size' ? ' · par nombre de participants' : ' · par date');
    renderFilters();
  }

  // Bandeau
  document.getElementById('bandCount').textContent = races.length;
  var upd = FD.fmtFull(D.updated);
  document.getElementById('updated').textContent = upd;
  document.getElementById('footerUpdated').textContent = 'Données vérifiées le ' + upd + '.';
  var t = FD.today(now);
  var next = races.filter(function (r) { return r.opens && FD.parse(r.opens) > t; })
    .sort(function (a, b) { return FD.parse(a.opens) - FD.parse(b.opens); })[0];
  document.getElementById('nextOpen').textContent = next ? next.name + ', ' + FD.fmtShort(next.opens) : 'aucune annoncée';

  // Recherche
  var input = document.getElementById('q');
  input.addEventListener('input', function () { state.q = input.value; update(); });
  document.getElementById('searchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    document.getElementById('courses').scrollIntoView({ behavior: 'smooth' });
  });

  // Alertes : liste des courses à cocher (suivi illimité parmi les courses suivies, R10)
  var pick = document.getElementById('pickList');
  pick.innerHTML = races.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'fr'); }).map(function (r) {
    return '<label class="check"><input type="checkbox" name="race" value="' + r.slug + '"> ' + esc(r.name) + ' <small>' + esc(M[r.mech].alert) + '</small></label>';
  }).join('');
  function follow(slug) {
    var box = pick.querySelector('input[value="' + slug + '"]');
    if (box) box.checked = true;
  }
  document.getElementById('grid').addEventListener('click', function (e) {
    var a = e.target.closest('[data-follow]');
    if (a) follow(a.getAttribute('data-follow'));
  });
  // Lien « Suivre cette course » depuis une fiche : index.html#suivre-<course>
  if (location.hash.indexOf('#suivre-') === 0) {
    follow(location.hash.slice(8));
    setTimeout(function () { document.getElementById('alertes').scrollIntoView(); }, 0);
  }

  function done(title, text) {
    document.getElementById('alertForm').hidden = true;
    document.getElementById('doneTitle').textContent = title;
    document.getElementById('doneText').textContent = text;
    document.getElementById('alertDone').hidden = false;
  }

  document.getElementById('alertForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = document.getElementById('formError');
    var email = document.getElementById('mail').value.trim();
    var chosen = Array.prototype.map.call(pick.querySelectorAll('input:checked'), function (b) { return b.value; });
    var wantsPush = document.getElementById('push').checked;
    err.hidden = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Indique une adresse email valide.'; err.hidden = false; return; }
    if (!chosen.length) { err.textContent = 'Coche au moins une course.'; err.hidden = false; return; }

    if (!FDAccount.configured) {
      done('Pas encore ouvert', "Les comptes et les alertes ne sont pas encore branchés : rien n'a été enregistré. En attendant, chaque fiche donne le lien officiel et les dates connues.");
      return;
    }
    FDAccount.session().then(function (s) {
      if (s) return FDAccount.follow(chosen, wantsPush).then(function () {
        done('Alertes enregistrées', 'Tu suis ' + chosen.length + (chosen.length > 1 ? ' courses' : ' course') + '. Tu peux les gérer dans ton espace.');
      });
      return FDAccount.signIn(email, { type: 'follow', races: chosen, push: wantsPush }).then(function () {
        done('Vérifie ta boîte mail', 'On t’a envoyé un lien de connexion. Clique dessus depuis cet appareil : tes alertes seront enregistrées automatiquement.');
      });
    }).catch(function (x) { err.textContent = x.message || 'Une erreur est survenue. Réessaie dans un instant.'; err.hidden = false; });
  });

  // Retour depuis le lien email : on reprend l'action en attente
  if (FDAccount.configured) {
    FDAccount.session().then(function (s) {
      if (!s) return;
      var a = FDAccount.takePending(function (x) { return x.type === 'follow'; });
      if (!a) return;
      return FDAccount.follow(a.races, a.push).then(function () {
        if (a.push && 'Notification' in window) Notification.requestPermission();
        done('Alertes enregistrées', 'Ton compte est créé et tu suis ' + a.races.length + (a.races.length > 1 ? ' courses.' : ' course.'));
        document.getElementById('alertes').scrollIntoView();
      });
    }).catch(function () {});
  }

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});

  update();
})();
