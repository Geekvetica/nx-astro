/**
 * The self-hosted Umami tracker (https://stats.geekvetica.cloud). Starlight's
 * `head` (astro.config.mjs) and the landing page render the same tag from here.
 *
 * `data-domains` limits collection to the production host, so dev, preview,
 * browser QA and CI never send events. Clicks are counted through
 * `data-umami-event*` attributes, with no tracking code of our own.
 */
export const TRACKER_SRC = 'https://stats.geekvetica.cloud/script.js';
export const WEBSITE_ID = 'f9f07bf4-3394-4fd6-b5ef-ad76cacb9b5d';
export const TRACKED_DOMAIN = 'nx-astro.geekveti.ca';

export const trackerAttributes = {
  defer: true,
  src: TRACKER_SRC,
  'data-website-id': WEBSITE_ID,
  'data-domains': TRACKED_DOMAIN,
  'data-do-not-track': 'true',
};

/** The tracker as an entry of Starlight's `head`. */
export const trackerHeadEntry = {
  tag: 'script',
  attrs: trackerAttributes,
};
