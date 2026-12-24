/*
 * The wiki's links to itself and to the main site, shared by the header, the footer, the
 * landing page and the head.
 */

export const MAIN_SITE = 'https://www.mysterria.net';
export const DISCORD_URL = 'https://discord.com/invite/jc7GSxBWgb';
export const FEEDBACK_URL = 'https://discord.com/channels/1401234466122498048/1562841992054968350';
export const BUGS_URL = 'https://discord.com/channels/1401234466122498048/1497579236377235486';
export const MAP_URL = 'https://map.mysterria.net/';
export const COMPANION_URL = 'https://modrinth.com/mod/coi-client';
export const SERVER_IP = 'mc.mysterria.net';

/** A page of the main site, in English like the wiki (the main site always has a language segment). */
export const mainUrl = (path = '') => `${MAIN_SITE}/en${path}`;

/** The main site's nav, in its order: every item leads to www.mysterria.net. */
export const MAIN_NAV = [
  {key: 'nav.guide', path: '/guide'},
  {key: 'nav.pathways', path: '/pathways'},
  {key: 'nav.store', path: '/store'},
  {key: 'nav.rules', path: '/rules'},
  {key: 'nav.news', path: '/news'},
] as const;
