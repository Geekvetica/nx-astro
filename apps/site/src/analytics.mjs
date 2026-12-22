/**
 * The self-hosted Umami tracker. Starlight's `head` (astro.config.mjs) and the
 * landing page render the same tag from here.
 *
 * The script is Umami 3.4.0's tracker, vendored in `public/umami/script.js`
 * and served from this site, so the page loads no script from another origin.
 * Only the counts go to the stats host (`data-host-url`, `/api/send`). Refresh
 * the copy when Umami is upgraded (k8s-gitops `applications/umami`) and check
 * it against the image: docs/maintenance/site-analytics.md.
 *
 * `data-domains` limits collection to the production host, so dev, preview,
 * browser QA and CI never send events. Clicks are counted through
 * `data-umami-event*` attributes, with no tracking code of our own.
 * `data-exclude-search` keeps query strings out of the recorded addresses.
 */
export const TRACKER_SRC = '/umami/script.js';
export const STATS_HOST = 'https://stats.geekvetica.cloud';
export const WEBSITE_ID = 'f9f07bf4-3394-4fd6-b5ef-ad76cacb9b5d';
export const TRACKED_DOMAIN = 'nx-astro.geekveti.ca';

/** The global function that the tracker calls before every send. */
const BEFORE_SEND = 'analyticsBeforeSend';

/**
 * Umami has no setting for Global Privacy Control, so this guard drops every
 * send when the browser signals it. The tracker sends as usual when this
 * function is missing, so it is inline and comes before the tracker: it cannot
 * fail to load separately.
 */
export const privacyGuard = `window.${BEFORE_SEND}=(type,payload)=>navigator.globalPrivacyControl?null:payload;`;

export const trackerAttributes = {
  defer: true,
  src: TRACKER_SRC,
  'data-website-id': WEBSITE_ID,
  'data-host-url': STATS_HOST,
  'data-domains': TRACKED_DOMAIN,
  'data-do-not-track': 'true',
  'data-exclude-search': 'true',
  'data-before-send': BEFORE_SEND,
};

/** The guard and the tracker as entries of Starlight's `head`. */
export const trackerHeadEntries = [
  { tag: 'script', content: privacyGuard },
  { tag: 'script', attrs: trackerAttributes },
];
