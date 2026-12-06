/* Chairside Media page configuration. Edit this file, not the customer-facing page.
 * Tracking is off by default and is always blocked on local/private preview hosts.
 * Turning it on is a separate launch decision; it is not needed for the fit check.
 */
window.CHAIRSIDE_CONFIG = Object.freeze({
  calendarUrl: 'https://calendar.app.google/QWa6fFxHmBtq1oi58',
  smsPhone: '+13526651018',
  contactEmail: 'hello@chairsidemedia.com', // Placeholder studio email; update once Launch Box 2 is live.
  postalAddress: '2881 NE 32nd St, Fort Lauderdale, FL 33306',
  // Existing NFC card destinations: /?clinic=thanos, stanton, or florida.
  // Only clinic keys listed here personalize the landing page.
  clinics: {
    thanos: { name: 'Thanos Dental Care', city: 'Weston' },
    stanton: { name: 'Stanton Smiles', city: 'Fort Lauderdale' },
    florida: { name: '', city: 'South Florida' }
  },
  // Add approved founder media here. Relative paths are based at the website root,
  // for example assets/founder-intro.mp4 and assets/founder-poster.jpg.
  // Empty videoUrl keeps the studio slate static and hides the play button.
  videoUrl: '',
  videoPoster: '',
  metaPixelId: '',
  trackingEnabled: false
});
