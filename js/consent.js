(function () {
  'use strict';
  var GA_MEASUREMENT_ID = 'G-9WF0KPJ19F';
  var CLARITY_ID = 'zaj7ewitwc';
  var KEY = 'consent-v3'; // v3 : ajout de Clarity, un ancien "accepté" ne le couvre pas
  var PREV_KEY = 'consent-v2';
  var OLD_KEY = 'ga-consent';
  var MAX_AGE_MS = 182 * 24 * 60 * 60 * 1000; // 6 mois, puis le choix est redemandé

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      var fromPrev = !raw;
      if (fromPrev) raw = localStorage.getItem(PREV_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || (o.v !== 'accepted' && o.v !== 'declined') || typeof o.t !== 'number') return null;
      var age = Date.now() - o.t;
      if (age < -60000 || age > MAX_AGE_MS) return null;
      if (fromPrev && o.v !== 'declined') return null; // seul un refus antérieur est conservé
      return o.v;
    } catch (e) { return null; }
  }
  function write(v) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: v, t: Date.now() }));
      localStorage.removeItem(OLD_KEY);
      localStorage.removeItem(PREV_KEY);
    } catch (e) {}
  }

  function currentLang() {
    var l = document.documentElement.lang;
    return l === 'fr' || l === 'es' ? l : 'en';
  }

  var PRIVACY = {
    en: '/privacy-policy.html',
    fr: '/fr/politique-de-confidentialite.html',
    es: '/es/politica-de-privacidad.html'
  };

  var TEXTS = {
    en: {
      title: 'Cookies and audience measurement',
      message: 'We measure audience with Google Analytics and Microsoft Clarity (which replays visits and draws heatmaps), only if you accept. Declining changes nothing about your visit, and nothing is stored before your choice. You can change your mind at any time with “Cookie settings” at the bottom of each page. See our',
      link: 'Privacy Policy', accept: 'Accept', decline: 'Decline', settings: 'Cookie settings'
    },
    es: {
      title: 'Cookies y medición de audiencia',
      message: 'Medimos la audiencia con Google Analytics y Microsoft Clarity (que reproduce las visitas y genera mapas de calor), solo si lo aceptas. Rechazar no cambia nada en tu visita y no se guarda nada antes de tu elección. Puedes cambiar de opinión en cualquier momento con «Configuración de cookies» al final de cada página. Consulta nuestra',
      link: 'Política de privacidad', accept: 'Aceptar', decline: 'Rechazar', settings: 'Configuración de cookies'
    },
    fr: {
      title: "Cookies et mesure d'audience",
      message: "Nous mesurons l'audience avec Google Analytics et Microsoft Clarity (qui rejoue les visites et produit des cartes de chaleur), uniquement si vous acceptez. Refuser ne change rien à votre visite, et rien n'est enregistré avant votre choix. Vous pouvez changer d'avis à tout moment avec « Paramètres des cookies » en bas de chaque page. Voir notre",
      link: 'Politique de confidentialité', accept: 'Accepter', decline: 'Refuser', settings: 'Paramètres des cookies'
    }
  };

  function clearGaCookies() {
    var host = location.hostname;
    var domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (n === '_clck' || n === '_clsk' || n === '_ga' || n.indexOf('_ga_') === 0 || n === '_gid' || n.indexOf('_gat') === 0) {
        domains.forEach(function (d) {
          document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }

  function loadGA4() {
    if (window.__ga4Loaded) return;
    window.__ga4Loaded = true;
    window['ga-disable-' + GA_MEASUREMENT_ID] = false;
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_MEASUREMENT_ID;
    document.head.appendChild(script);
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', GA_MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: 34128000, // 13 mois maximum
      cookie_flags: 'SameSite=Lax;Secure'
    });
  }

  function loadClarity() {
    if (window.__clarityLoaded) return;
    window.__clarityLoaded = true;
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.clarity.ms/tag/' + CLARITY_ID;
    document.head.appendChild(script);
  }

  function removeBanner() {
    var el = document.getElementById('cookieConsent');
    if (el) el.remove();
  }

  function choose(value) {
    var previous = read();
    write(value);
    removeBanner();
    if (value === 'accepted') {
      loadGA4();
      loadClarity();
    } else {
      if (window.clarity) window.clarity('consent', false); // efface les cookies Clarity
      window['ga-disable-' + GA_MEASUREMENT_ID] = true;
      clearGaCookies();
      if (previous === 'accepted' || window.__ga4Loaded) location.reload();
    }
  }

  function showBanner() {
    var existing = document.getElementById('cookieConsent');
    if (existing) { var b = existing.querySelector('button'); if (b) b.focus(); return; }
    var lang = currentLang();
    var t = TEXTS[lang];
    var banner = document.createElement('div');
    banner.className = 'cookie-consent';
    banner.id = 'cookieConsent';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-labelledby', 'cookieTitle');
    var h = document.createElement('p');
    h.id = 'cookieTitle';
    h.className = 'cookie-consent-title';
    h.textContent = t.title;
    var p = document.createElement('p');
    p.appendChild(document.createTextNode(t.message + ' '));
    var a = document.createElement('a');
    a.href = PRIVACY[lang];
    a.textContent = t.link;
    p.appendChild(a);
    p.appendChild(document.createTextNode('.'));
    var actions = document.createElement('div');
    actions.className = 'cookie-consent-actions';
    var dec = document.createElement('button');
    dec.type = 'button'; dec.className = 'cookie-btn'; dec.id = 'cookieDecline'; dec.textContent = t.decline;
    var acc = document.createElement('button');
    acc.type = 'button'; acc.className = 'cookie-btn'; acc.id = 'cookieAccept'; acc.textContent = t.accept;
    actions.appendChild(dec); actions.appendChild(acc);
    banner.appendChild(h); banner.appendChild(p); banner.appendChild(actions);
    document.body.appendChild(banner);
    acc.addEventListener('click', function () { choose('accepted'); });
    dec.addEventListener('click', function () { choose('declined'); });
  }

  function bindSettings(el) {
    el.addEventListener('click', function (e) { e.preventDefault(); showBanner(); });
  }

  function addSettingsLink() {
    var holder = document.querySelector('.footer-links');
    if (holder && !document.getElementById('cookieSettings')) {
      holder.appendChild(document.createTextNode(' · '));
      var a = document.createElement('a');
      a.href = '#';
      a.id = 'cookieSettings';
      a.textContent = TEXTS[currentLang()].settings;
      bindSettings(a);
      holder.appendChild(a);
    }
    var extra = document.querySelectorAll('[data-cookie-settings]');
    for (var i = 0; i < extra.length; i++) bindSettings(extra[i]);
  }

  document.addEventListener('DOMContentLoaded', function () {
    addSettingsLink();
    var consent = read();
    if (consent === 'accepted') {
      loadGA4();
      loadClarity();
    } else if (consent === 'declined') {
      window['ga-disable-' + GA_MEASUREMENT_ID] = true;
    } else {
      showBanner();
    }
  });
})();
