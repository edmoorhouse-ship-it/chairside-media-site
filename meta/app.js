(() => {
  'use strict';

  const config = window.CHAIRSIDE_CONFIG || {};
  const DEFAULT_CALENDAR = 'https://calendar.app.google/QWa6fFxHmBtq1oi58';
  const DEFAULT_PHONE = '+13526651018';
  const DEFAULT_EMAIL = 'hello@chairsidemedia.com';
  const DEFAULT_ADDRESS = '2881 NE 32nd St, Fort Lauderdale, FL 33306';
  const get = id => document.getElementById(id);

  function safeCalendar(value) {
    try {
      const url = new URL(value || DEFAULT_CALENDAR);
      return url.protocol === 'https:' && !url.username && !url.password
        ? url.href : DEFAULT_CALENDAR;
    } catch { return DEFAULT_CALENDAR; }
  }
  const calendarUrl = safeCalendar(config.calendarUrl);
  const smsPhone = /^\+[1-9]\d{6,14}$/.test(config.smsPhone || '')
    ? config.smsPhone : DEFAULT_PHONE;
  const contactEmail = /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(config.contactEmail || '')
    ? config.contactEmail : DEFAULT_EMAIL;
  const postalAddress = typeof config.postalAddress === 'string' && config.postalAddress.trim()
    ? config.postalAddress.trim() : DEFAULT_ADDRESS;
  document.querySelectorAll('[data-contact-email]').forEach(link => {
    link.textContent = contactEmail;
    link.href = `mailto:${contactEmail}`;
  });
  document.querySelectorAll('[data-postal-address]').forEach(element => {
    element.textContent = postalAddress;
  });

  // Keep existing NFC tap destinations working when this landing becomes the root page.
  // Clinic names come only from the configured map, never from arbitrary URL text.
  const clinicKey = (new URLSearchParams(window.location.search).get('clinic') || '').trim().toLowerCase();
  const clinics = config.clinics && typeof config.clinics === 'object' ? config.clinics : {};
  const clinic = Object.prototype.hasOwnProperty.call(clinics, clinicKey) ? clinics[clinicKey] : null;
  const clinicName = typeof clinic?.name === 'string' ? clinic.name.trim() : '';
  const clinicCity = typeof clinic?.city === 'string' ? clinic.city.trim() : '';
  const clinicContext = clinicName ? `Prepared for: ${clinicName}${clinicCity ? ` (${clinicCity})` : ''}` : '';
  const audience = document.querySelector('.audience');
  if (clinic && audience) {
    audience.textContent = clinicName
      ? `Prepared for ${clinicName}${clinicCity ? ` · ${clinicCity}` : ''}`
      : 'For Florida cosmetic & implant practices';
    document.title = clinicName
      ? `Chairside Media | Prepared for ${clinicName}`
      : 'Chairside Media | For Florida dental practices';
    document.body.dataset.clinic = clinicKey;
  }

  // Campaign URLs retain their attribution while sharing the approved page copy.
  const adVariants = new Set(['crew', 'canva', 'google']);
  const requestedAd = new URLSearchParams(window.location.search).get('ad');
  const adKey = adVariants.has(requestedAd) ? requestedAd : 'default';
  document.body.dataset.ad = adKey;

  // Optional analytics never receives the practice, city, role or form values.
  function isPrivateHost(hostname) {
    const host = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
    if (!host || !host.includes('.') || host === 'localhost' || host.endsWith('.localhost') ||
        host.endsWith('.local') || host.endsWith('.lan') || host.endsWith('.test') ||
        host.endsWith('.invalid') || host === '::1' || host === '::' ||
        /^(fc|fd)[a-f0-9]*:/.test(host) || /^fe[89ab][a-f0-9]*:/.test(host)) return true;
    const octets = host.split('.').map(Number);
    if (octets.length === 4 && octets.every(n => Number.isInteger(n) && n >= 0 && n <= 255)) {
      const [a, b] = octets;
      return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
    }
    return false;
  }
  const pixelId = String(config.metaPixelId || '').trim();
  const trackingAllowed = config.trackingEnabled === true && /^\d{15,16}$/.test(pixelId) &&
    window.location.protocol === 'https:' && !isPrivateHost(window.location.hostname);
  let analyticsReady = false;
  if (trackingAllowed) {
    try {
      if (typeof window.fbq !== 'function') {
        const queue = function () {
          if (queue.callMethod) queue.callMethod.apply(queue, arguments);
          else queue.queue.push(arguments);
        };
        queue.push = queue;
        queue.loaded = true;
        queue.version = '2.0';
        queue.queue = [];
        window.fbq = queue;
        if (!window._fbq) window._fbq = queue;
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://connect.facebook.net/en_US/fbevents.js';
        document.head.append(script);
      }
      window.fbq('init', pixelId);
      window.fbq('track', 'PageView', { ad_variant: adKey });
      analyticsReady = true;
    } catch { /* Analytics failure must not interrupt the page. */ }
  }
  function trackInteraction(eventName) {
    if (!trackingAllowed || !analyticsReady) return;
    try { window.fbq('trackCustom', eventName, { ad_variant: adKey }); }
    catch { /* The fit check and booking links work without analytics. */ }
  }

  const filmDialog = get('filmDialog');
  const fitDialog = get('fitDialog');
  const sampleVideo = get('sampleVideo');
  const dialogOpeners = new WeakMap();
  const mobileCta = document.querySelector('.mobile-cta');
  const heroAction = document.querySelector('.hero-actions .open-fit');
  const pageActions = [...document.querySelectorAll('.open-fit')]
    .filter(action => !action.closest('.header, .mobile-cta'));

  function visibleInViewport(element) {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 &&
      rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
  }
  function updateStickyCta() {
    if (!mobileCta || !heroAction) return;
    const passedHero = heroAction.getBoundingClientRect().bottom <= 0;
    mobileCta.hidden = !passedHero || Boolean(document.querySelector('dialog[open]')) ||
      pageActions.some(visibleInViewport);
  }
  let stickyFrame = 0;
  function scheduleStickyUpdate() {
    if (stickyFrame) return;
    stickyFrame = window.requestAnimationFrame(() => {
      stickyFrame = 0;
      updateStickyCta();
    });
  }
  if (mobileCta) mobileCta.hidden = true;
  window.addEventListener('scroll', scheduleStickyUpdate, { passive: true });
  window.addEventListener('resize', scheduleStickyUpdate);

  function pauseSampleVideo() {
    sampleVideo?.pause();
  }
  if ('IntersectionObserver' in window) {
    const mediaObserver = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        const fullscreen = document.fullscreenElement === target || target.webkitDisplayingFullscreen;
        if (!isIntersecting && !fullscreen) target.pause();
      });
    });
    if (sampleVideo) mediaObserver.observe(sampleVideo);
    const actionObserver = new IntersectionObserver(scheduleStickyUpdate);
    pageActions.forEach(action => actionObserver.observe(action));
  }

  // The same assets/ path works at /start/, in an extracted ZIP, and in a one-file review.
  const configScript = [...document.scripts].find(script => {
    try { return /\/meta\/config\.js$/.test(new URL(script.src).pathname); }
    catch { return false; }
  });
  const mediaBase = configScript ? new URL('../', configScript.src).href : document.baseURI;
  function configuredMedia(value, extension, embeddedType) {
    if (typeof value !== 'string' || !value.trim()) return null;
    const raw = value.trim();
    // The standalone exporter can embed approved media without a separate assets folder.
    if (embeddedType.test(raw)) return raw;
    if (raw.replace(/\\/g, '/').startsWith('//')) return null;
    const relative = !/^[a-z][a-z\d+.-]*:/i.test(raw);
    try {
      const url = new URL(raw, mediaBase);
      if ((!relative && url.protocol !== 'https:') || url.username || url.password ||
          !extension.test(url.pathname)) return null;
      return url.href;
    } catch { return null; }
  }
  const videoUrl = configuredMedia(config.videoUrl, /\.mp4$/i, /^data:video\/mp4;base64,[a-z\d+/=\s]+$/i);
  const videoPoster = configuredMedia(config.videoPoster, /\.(?:png|jpe?g|webp|avif)$/i, /^data:image\/(?:png|jpeg|webp|avif);base64,[a-z\d+/=\s]+$/i);
  const filmButtons = [...document.querySelectorAll('.open-film')];
  const founderPoster = get('founderPoster');
  const studioContent = document.querySelector('.hero-studio .studio-slate-content');
  const founderStatus = get('founderIntroStatus');
  let videoReady = Boolean(videoUrl && sampleVideo && filmDialog);
  filmButtons.forEach(button => { button.hidden = !videoReady; });
  if (founderStatus) founderStatus.hidden = videoReady;
  if (videoReady) {
    sampleVideo.src = videoUrl;
    sampleVideo.preload = 'metadata';
    if (videoPoster) {
      sampleVideo.poster = videoPoster;
      if (founderPoster) {
        founderPoster.addEventListener('load', () => {
          if (!videoReady) return;
          founderPoster.hidden = false;
          if (studioContent) studioContent.hidden = true;
        });
        founderPoster.addEventListener('error', () => {
          founderPoster.hidden = true;
          if (studioContent) studioContent.hidden = false;
        });
        founderPoster.src = videoPoster;
      }
    }
    const fallback = sampleVideo.querySelector('a');
    if (fallback) fallback.href = videoUrl;
    sampleVideo.addEventListener('error', () => {
      videoReady = false;
      filmButtons.forEach(button => { button.hidden = true; });
      if (founderPoster) founderPoster.hidden = true;
      if (studioContent) studioContent.hidden = false;
      if (founderStatus) {
        founderStatus.textContent = 'Founder intro coming soon';
        founderStatus.hidden = false;
      }
      if (filmDialog.open) filmDialog.close();
    });
    sampleVideo.load();
  }

  function openDialog(dialog, opener) {
    if (!dialog || dialog.open) return;
    pauseSampleVideo();
    document.querySelectorAll('dialog[open]').forEach(other => {
      if (other !== dialog) other.close();
    });
    dialogOpeners.set(dialog, opener);
    dialog.showModal();
    document.body.classList.add('dialog-open');
    updateStickyCta();
  }
  [filmDialog, fitDialog].filter(Boolean).forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (dialog === filmDialog) sampleVideo?.pause();
      if (!document.querySelector('dialog[open]')) {
        document.body.classList.remove('dialog-open');
        updateStickyCta();
        const opener = dialogOpeners.get(dialog);
        if (opener?.isConnected) opener.focus({ preventScroll: true });
      }
    });
  });
  document.querySelectorAll('[data-close]').forEach(button => {
    button.addEventListener('click', () => {
      const dialog = get(button.dataset.close);
      if (dialog?.open) dialog.close();
    });
  });
  document.querySelectorAll('.open-film').forEach(button => {
    button.addEventListener('click', event => {
      event.preventDefault();
      if (!videoReady) return;
      openDialog(filmDialog, button);
      sampleVideo?.play().catch(() => { /* Native controls remain available. */ });
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseSampleVideo();
  });

  // Contact choices are always available. Optional context prepares a user-reviewed SMS.
  const form = get('fitForm');
  const result = get('fitResult');
  const calendarLink = get('calendarLink');
  const smsLink = get('smsLink');
  const copyButton = get('copyDetails');
  const copyStatus = get('copyStatus');
  const fitStatus = get('fitStatus');
  const roleLabels = {
    owner: 'Practice owner / dentist',
    manager: 'Office manager',
    associate: 'Associate dentist',
    staff: 'Other dental team member'
  };
  let detailsText = '';
  const clean = value => String(value || '').trim().replace(/\s+/g, ' ');

  function updateFitCheck() {
    if (!form || !result || !calendarLink || !smsLink) return;
    const name = clean(get('practiceName')?.value);
    const city = clean(get('practiceCity')?.value);
    const role = get('practiceRole')?.value;
    const treatments = [...form.querySelectorAll('input[name="treatment"]:checked')]
      .map(input => input.value);
    const spend = get('marketingSpend')?.value;
    const enteredDetails = [
      ...(name ? [`Practice: ${name}`] : []),
      ...(city ? [`City: ${city}, Florida`] : []),
      ...(roleLabels[role] ? [`Role: ${roleLabels[role]}`] : []),
      ...(treatments.length ? [`Treatments: ${treatments.join(', ')}`] : []),
      ...(spend ? [`Monthly marketing spend: ${spend}`] : [])
    ].join('\n');
    // An NFC destination identifies the page, not a submitted practice identity.
    detailsText = enteredDetails ? [clinicContext, enteredDetails].filter(Boolean).join('\n') : '';
    result.hidden = false;
    calendarLink.href = calendarUrl;
    const messageDetails = [clinicContext, enteredDetails].filter(Boolean).join('\n');
    const smsText = `Hi Evan, I’m interested in the Chairside Media $850 first-month pilot.${messageDetails ? `\n\n${messageDetails}` : ''}`;
    smsLink.href = `sms:${smsPhone}?body=${encodeURIComponent(smsText)}`;
    if (copyButton) copyButton.hidden = !enteredDetails;
    if (copyStatus) copyStatus.textContent = '';
  }
  document.querySelectorAll('.open-fit').forEach(opener => {
    opener.addEventListener('click', event => {
      event.preventDefault();
      openDialog(fitDialog, opener);
      updateFitCheck();
      if (fitStatus) fitStatus.textContent = 'Choose a calendar time or text Evan. Practice details are optional.';
      get('fitTitle')?.focus({ preventScroll: true });
    });
  });
  form?.addEventListener('submit', event => event.preventDefault());
  form?.addEventListener('input', updateFitCheck);
  form?.addEventListener('change', updateFitCheck);
  calendarLink?.addEventListener('click', () => {
    trackInteraction('CalendarClick');
  });
  smsLink?.addEventListener('click', () => {
    trackInteraction('TextClick');
  });
  copyButton?.addEventListener('click', async () => {
    if (!detailsText || !copyStatus) return;
    const textToCopy = detailsText;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(textToCopy);
      document.dispatchEvent(new Event('chairside:fit-summary-copied'));
      if (detailsText === textToCopy) copyStatus.textContent = 'Practice details copied. Paste them whenever you need them.';
    } catch {
      if (detailsText === textToCopy) {
        copyStatus.textContent = `Copy isn’t available in this browser. You can select and copy this text: ${textToCopy}`;
      }
    }
  });
  updateFitCheck();
  updateStickyCta();
})();
