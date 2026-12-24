/*
 * Pages that were renamed, merged or removed, and where their readers go now. Used by
 * astro.config.mjs (meta-refresh pages, for hosts without redirect rules) and by
 * scripts/redirects.mjs, which writes the real 301s for Cloudflare and nginx. Run it after a change here.
 */

/** The old wiki's per-Pathway pages, which now live on the main site. */
export const OLD_PATHWAYS = [
    'abyss', 'chained', 'darkness', 'death', 'demoness', 'door', 'emperor', 'error',
    'fool', 'fortune', 'giant', 'hanged', 'hermit', 'justiciar', 'moon', 'mother',
    'paragon', 'priest', 'sun', 'tower', 'tyrant', 'visionary', 'aeon', 'chaos',
    'chaosmist', 'condenser', 'devouring', 'edict', 'everlasting', 'patriarch', 'secondlaw', 'sublunary',
];

/** Old address (without slashes at the ends) -> new one. English had an /en/ prefix once; the others left in Epoch III. */
export const OLD_LANGUAGES = ['en', 'uk', 'ro', 'de', 'es', 'fr', 'zh-tw', 'zh-cn'];

export const MOVED = {
    // before Epoch II
    'support/about': '/',
    'promoters/application': '/',
    'guides/archive': '/',
    'guides/silkroad': '/',
    'misc/creator-program': '/',
    'guides/daily': '/guides/emporium/',
    'guides/tperks': '/guides/towns/',
    'guides/shards': '/guides/energy-shards/',
    // Epoch III: systems that were merged, renamed or are gone
    'magic/introduction': '/general/start-here/',
    'magic/pathways': 'https://www.mysterria.net/en/pathways',
    'magic/health': '/magic/spirituality/',
    'magic/mutation': '/magic/madness/',
    'magic/ordeals': '/magic/losing-control/',
    'magic/church-management': '/magic/churches/',
    'magic/church-perks': '/magic/churches/',
    'guides/client-mod': '/general/start/',
    'guides/nations-and-wars': '/guides/towns/',
    'firearms/kleins-repeater': '/firearms/',
    'firearms/deathknell-revolver': '/firearms/',
    'firearms/steam-rifle': '/firearms/',
};
