/*
 * The wiki's sidebar, shared by astro.config.mjs (Starlight) and the search index
 * (src/pages/search/en.json.ts), so search results can name each page's section.
 *
 * Small sections, so each one can be scanned at a glance. They follow a player's road: start, get stronger,
 * stay alive, then the world, its fights, money, weapons, towns and the late game. Every section is folded
 * except the one holding the page being read. Pages keep their folders and so their URLs, which already rank.
 */
export const sidebar = [
    {
        label: 'Start here',
        collapsed: true,
        items: ['general/start-here', 'general/start', 'general/commands', 'guides/inviting-a-friend'],
    },
    {
        label: 'Getting Stronger',
        collapsed: true,
        items: [
            'magic/becoming-a-beyonder',
            'magic/pathways',
            'magic/acting',
            'magic/rituals',
            'magic/brewing',
            'magic/inspiration',
            'magic/loot',
            'magic/changing-pathways',
            'magic/boons',
        ],
    },
    {
        label: 'Pathway Abilities',
        collapsed: true,
        items: [
            'abilities/fool', 'abilities/error', 'abilities/door',
            'abilities/sun', 'abilities/visionary', 'abilities/tyrant', 'abilities/tower', 'abilities/hanged',
            'abilities/darkness', 'abilities/death', 'abilities/giant',
            'abilities/priest', 'abilities/demoness',
            'abilities/hermit', 'abilities/paragon',
            'abilities/mother', 'abilities/moon',
            'abilities/abyss', 'abilities/chained',
            'abilities/emperor', 'abilities/justiciar',
            'abilities/fortune',
        ],
    },
    {
        label: 'Boon Abilities',
        collapsed: true,
        items: [
            'abilities/aeon', 'abilities/chaos', 'abilities/chaosmist', 'abilities/condenser', 'abilities/devouring',
            'abilities/edict', 'abilities/everlasting', 'abilities/patriarch', 'abilities/secondlaw', 'abilities/sublunary',
        ],
    },
    {
        label: 'Staying Alive and Sane',
        collapsed: true,
        items: [
            'magic/spirituality',
            'magic/madness',
            'magic/losing-control',
            'magic/death',
            'magic/fighting',
            'magic/conditions',
            'magic/rest-and-meditation',
        ],
    },
    {
        label: 'The World',
        collapsed: true,
        items: [
            'guides/kingdoms-and-cities',
            'guides/cities-and-travel',
            'general/world-and-safety',
            'guides/ships',
            'guides/ship-parts',
            'guides/spirit-and-astral-world',
        ],
    },
    {
        label: 'Creatures and Events',
        collapsed: true,
        items: [
            'magic/creatures',
            'magic/wild-beyonders',
            'guides/dungeons',
            'guides/bosses',
            'guides/outer-gods-anchors',
            'guides/cosmos-incursions',
            'magic/crimson-moon',
            'guides/tides',
        ],
    },
    {
        label: 'Weapons and Gear',
        collapsed: true,
        items: [
            'firearms',
            'firearms/crafting',
            'firearms/ammunition',
            'firearms/attachments',
            'guides/swords',
            'guides/the-eight-swords',
            'magic/sealed-artifacts',
            'magic/charms',
            'magic/every-charm',
            'guides/special-items',
        ],
    },
    {
        label: 'Money and Work',
        collapsed: true,
        items: [
            'guides/economy',
            'guides/commissions',
            'guides/emporium',
            'guides/agora',
            'guides/battle-pass',
            'guides/couriers',
            'guides/beverages',
        ],
    },
    {
        label: 'Towns and Company',
        collapsed: true,
        items: ['guides/towns', 'guides/orders', 'guides/energy-shards', 'magic/churches', 'guides/titles', 'magic/chronicle'],
    },
    {
        label: 'Power and Secrets',
        collapsed: true,
        items: [
            'magic/divination',
            'magic/honorific-names',
            'magic/anchors',
            'magic/overflow',
            'magic/uniqueness',
            'magic/usurpation',
            'magic/sequence-zero',
        ],
    },
];
