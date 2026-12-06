/* Basic consent: no Google tag or analytics request before an affirmative choice.
 * Never reads form values, query strings, fragments, dynamic titles or link details. */
(() => {
  'use strict';
  const config = window.CHAIRSIDE_ANALYTICS_CONFIG || {};
  const preferenceKey = 'chairside.analytics-choice.v1';
  const maxAge = 180 * 24 * 60 * 60 * 1000;
  const location = window.location;
  const routes = {
    '/': ['home', '/'], '/index.html': ['home', '/'],
    '/start/': ['practice_fit', '/start/'], '/start/index.html': ['practice_fit', '/start/'],
    '/meta/': ['practice_fit', '/start/'], '/meta/index.html': ['practice_fit', '/start/'],
    '/remote-vs-onsite-dental-video/': ['comparison', '/remote-vs-onsite-dental-video/'],
    '/remote-vs-onsite-dental-video/index.html': ['comparison', '/remote-vs-onsite-dental-video/'],
    '/privacy': ['privacy', '/privacy'], '/privacy.html': ['privacy', '/privacy'],
    '/start/privacy': ['practice_privacy', '/start/privacy'],
    '/start/privacy.html': ['practice_privacy', '/start/privacy'],
    '/meta/privacy': ['practice_privacy', '/start/privacy'],
    '/meta/privacy.html': ['practice_privacy', '/start/privacy']
  };
  const route = routes[location.pathname];
  if (!route) return;
  const preview = [...document.querySelectorAll('meta[name="robots"]')]
    .some(node => /noindex/i.test(node.content || ''));
  const eligible = config.enabled === true && !preview && location.protocol === 'https:' &&
    location.hostname === config.allowedHostname && /^G-[A-Z0-9]+$/.test(config.measurementId || '');
  const disableKey = 'ga-disable-' + config.measurementId;
  window[disableKey] = true;
  const allowedReferrers = new Set([
    'https://google.com', 'https://www.google.com', 'https://www.google.ca',
    'https://www.google.co.uk', 'https://www.google.com.au',
    'https://bing.com', 'https://www.bing.com', 'https://search.yahoo.com',
    'https://duckduckgo.com', 'https://www.duckduckgo.com',
    'https://search.brave.com', 'https://www.ecosia.org',
    'https://chatgpt.com', 'https://chat.openai.com',
    'https://perplexity.ai', 'https://www.perplexity.ai',
    'https://claude.ai', 'https://gemini.google.com',
    'https://copilot.microsoft.com', 'https://grok.com'
  ]);
  function cleanReferrer(value) {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' || url.username || url.password) return '';
      return url.origin === location.origin || allowedReferrers.has(url.origin) ? url.origin + '/' : '';
    } catch { return ''; }
  }
  const pageData = Object.freeze({
    page_type: route[0], page_title: route[0],
    page_location: location.origin + route[1],
    page_referrer: cleanReferrer(document.referrer)
  });
  const denied = Object.freeze({
    analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'
  });
  function readChoice(raw) {
    try {
      const item = JSON.parse(raw);
      return item && item.version === 1 && ['accepted', 'declined'].includes(item.choice) &&
        Number.isFinite(item.savedAt) && item.savedAt <= Date.now() && Date.now() - item.savedAt < maxAge
        ? item.choice : null;
    } catch { return null; }
  }
  let choice = null;
  try { choice = readChoice(window.localStorage.getItem(preferenceKey)); } catch { /* Memory-only choice. */ }
  let tagStarted = false, tag = null, pageViewSent = false, gtag = null, unsavedChoice = false;
  function send(name) {
    if (!eligible || choice !== 'accepted' || !gtag || window[disableKey]) return;
    gtag('event', name, { send_to: config.measurementId, ...pageData });
  }
  function start() {
    if (!eligible || choice !== 'accepted') return;
    window[disableKey] = false;
    if (!tag) {
      tagStarted = true;
      window.dataLayer = window.dataLayer || [];
      gtag = function () { window.dataLayer.push(arguments); };
      window.gtag = gtag;
      gtag('consent', 'default', { ...denied });
      gtag('set', 'ads_data_redaction', true);
      gtag('set', 'url_passthrough', false);
      // Protect tag-level initialization too, before any stream config is processed.
      gtag('set', { ...pageData, send_page_view: false,
        allow_google_signals: false, allow_ad_personalization_signals: false,
        campaign_id: '', campaign_name: '', campaign_source: '', campaign_medium: '',
        campaign_term: '', campaign_content: '' });
      gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
      gtag('js', new Date());
      gtag('config', config.measurementId, {
        ...pageData, send_page_view: false,
        allow_google_signals: false, allow_ad_personalization_signals: false,
        cookie_prefix: 'chairside', cookie_domain: 'none', cookie_path: '/',
        cookie_expires: maxAge / 1000, cookie_update: false,
        // No campaign query values are accepted. Keep source attribution in the safe referrer.
        campaign_id: '', campaign_name: '', campaign_source: '', campaign_medium: '',
        campaign_term: '', campaign_content: ''
      });
      tag = document.createElement('script');
      tag.async = true;
      tag.referrerPolicy = 'no-referrer';
      tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + config.measurementId;
      document.head.append(tag);
    }
    if (!pageViewSent) { pageViewSent = true; send('page_view'); }
  }
  function stop() {
    // Disable before clearing queued work, updating consent or allowing unload events.
    window[disableKey] = true;
    if (window.dataLayer) window.dataLayer.length = 0;
    if (gtag) gtag('consent', 'update', { ...denied });
    if (tag) tag.remove();
    tag = null;
    // Host-only, prefixed cookies are ours; unrelated cookies remain unchanged.
    for (const part of document.cookie.split(';')) {
      const name = part.trim().split('=')[0];
      if (/^chairside_ga(?:_[A-Z0-9]+)?$/.test(name))
        document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax; Secure';
    }
  }
  const panel = document.createElement('section');
  panel.className = 'analytics-choice';
  panel.id = 'analytics-choice';
  panel.setAttribute('aria-label', 'Analytics preferences');
  panel.innerHTML = '<h2>Help us understand what works?</h2>' +
    '<p>With your permission, Google Analytics measures visits and clicks on booking, text and copy buttons. We exclude your form answers, URL query details and advertising features. You can change your choice anytime.</p>' +
    '<p><a href="/privacy.html">Read our privacy notice</a></p>' +
    '<p class="analytics-choice-status" role="status"></p>' +
    '<div class="analytics-choice-actions"><button type="button" data-analytics-choice="accepted">Accept analytics</button>' +
    '<button type="button" data-analytics-choice="declined">Decline analytics</button></div>' +
    '<button type="button" class="analytics-choice-close" data-analytics-close>Keep current choice</button>';
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'analytics-settings';
  settings.textContent = 'Privacy settings';
  settings.setAttribute('aria-controls', panel.id);
  settings.setAttribute('aria-expanded', 'false');
  document.body.append(panel, settings);
  const status = panel.querySelector('.analytics-choice-status');
  const close = panel.querySelector('[data-analytics-close]');
  function show(open) {
    panel.hidden = !open;
    settings.setAttribute('aria-expanded', String(open));
    close.hidden = !choice;
    status.textContent = !eligible ? 'Analytics is currently off on this page.' :
      choice === 'accepted' ? 'Analytics is on. Declining stops it, clears our analytics cookies and reloads this page.' :
      choice === 'declined' ? 'Analytics is off. Your choice is saved in this browser.' : '';
  }
  function choose(next) {
    if (!['accepted', 'declined'].includes(next)) return;
    const previouslyStarted = tagStarted;
    choice = next;
    let saved = false;
    try {
      window.localStorage.setItem(preferenceKey, JSON.stringify({ version: 1, choice, savedAt: Date.now() }));
      saved = true;
    } catch { /* Honor the choice on this page even if storage is blocked. */ }
    unsavedChoice = !saved;
    if (choice === 'accepted') start(); else stop();
    show(!saved);
    if (!saved) status.textContent = 'Your browser could not save this choice. It applies to this page only.';
    else settings.focus();
    // Reload removes Google's installed timers/listeners. No tag loads after denial.
    if (choice === 'declined' && previouslyStarted && saved) location.reload();
  }
  panel.addEventListener('click', event => {
    const button = event.target.closest('[data-analytics-choice]');
    if (button) choose(button.getAttribute('data-analytics-choice'));
  });
  settings.addEventListener('click', () => {
    show(true);
    panel.querySelector('[data-analytics-choice]').focus();
  });
  close.addEventListener('click', () => { show(false); settings.focus(); });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && choice) { show(false); settings.focus(); }
  });
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.startsWith('https://calendar.app.google/')) send('booking_link_click');
    else if (/^sms:/i.test(href)) send('sms_click');
  });
  document.addEventListener('chairside:fit-summary-copied', () => send('fit_summary_copy'));
  function syncChoice(next) {
    choice = next;
    if (choice === 'accepted') start();
    else { stop(); if (tagStarted) location.reload(); }
    show(!choice);
  }
  window.addEventListener('storage', event => {
    if (event.key === preferenceKey || event.key === null) {
      const next = readChoice(event.newValue);
      if (!(unsavedChoice && choice === 'declined' && next === 'accepted')) syncChoice(next);
    }
  });
  window.addEventListener('pageshow', () => {
    if (unsavedChoice) return;
    try {
      const latest = readChoice(window.localStorage.getItem(preferenceKey));
      if (latest !== choice) syncChoice(latest);
    } catch { /* Keep the in-memory choice when storage is unavailable. */ }
  });
  show(!choice);
  if (choice === 'accepted') start(); else stop();
})();
