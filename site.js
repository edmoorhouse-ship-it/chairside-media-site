(() => {
  const config = window.CHAIRSIDE_CONFIG || {};
  const emailValue = String(config.contactEmail || '').trim();
  const contactEmail = /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i.test(emailValue)
    ? emailValue : 'hello@chairsidemedia.com';
  const postalAddress = typeof config.postalAddress === 'string' && config.postalAddress.trim()
    ? config.postalAddress.trim() : '2881 NE 32nd St, Fort Lauderdale, FL 33306';
  document.querySelectorAll('[data-contact-email]').forEach(link => {
    link.href = `mailto:${encodeURIComponent(contactEmail).replace(/%40/g, '@')}`;
    link.textContent = contactEmail;
  });
  document.querySelectorAll('[data-postal-address]').forEach(node => {
    node.textContent = postalAddress;
  });
  const params = new URLSearchParams(window.location.search);
  const clinicKey = (params.get('clinic') || '').toLowerCase();
  const clinics = {
    thanos: { name: 'Thanos Dental Care', city: 'Weston' },
    stanton: { name: 'Stanton Smiles', city: 'Fort Lauderdale' },
    florida: { name: '', city: 'South Florida' }
  };
  const clinic = clinics[clinicKey];
  const campaign = /\/start(?:\/|$)/.test(window.location.pathname) || !!clinic;
  if (campaign) {
    document.body.classList.add('campaign');
    document.getElementById('heroIntro').textContent = clinic?.name ? `A video concept for ${clinic.name}` : 'For cosmetic & implant dental practices';
    document.getElementById('heroHeading').innerHTML = '45 minutes in.<br>18 videos out.<br>All you.';
    document.getElementById('heroDescription').textContent = 'One guided conversation becomes a month of short videos for your practice. Edited by people. Approved by you.';
    document.getElementById('heroSmall').textContent = '$850 for your first month. Then $1,850/month.';
    document.title = clinic?.name ? `Chairside Media | A video concept for ${clinic.name}` : 'Chairside Media | 18 videos. One conversation.';
    if (clinic?.name) {
      document.getElementById('textEvan').href = `sms:+13526651018?body=${encodeURIComponent(`Hi Evan, I saw the Chairside Media concept for ${clinic.name}. I'd like to talk about videos for our practice.`)}`;
    }
  }
})();
