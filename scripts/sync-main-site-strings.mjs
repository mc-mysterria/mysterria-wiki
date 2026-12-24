/*
 * Copies the header and footer strings from the main site's English locale file into
 * src/content/i18n/en.json, so the wiki's chrome keeps the main site's wording.
 *
 *   node scripts/sync-main-site-strings.mjs ../mysteria-frontend/src/locales
 *
 * Only the copied keys in the table below are written; every other key in the file (the search
 * box, the landing page) is the wiki's own and is kept.
 */
import fs from 'node:fs';
import path from 'node:path';

const M = (process.argv[2] ?? '../mysteria-frontend/src/locales') + '/';
const OUT = path.join(import.meta.dirname, '..', 'src/content/i18n/en.json');
const map = {
  'nav.guide': 'navGame', 'nav.pathways': 'navPathways', 'nav.store': 'navShop', 'nav.rules': 'navRules',
  'nav.news': 'navNews', 'nav.wiki': 'navWiki',
  'header.navLabel': 'header.navLabel', 'header.themeDark': 'header.themeDark', 'header.themeLight': 'header.themeLight',
  'header.toggleNav': 'header.toggleNav', 'header.closeNav': 'header.closeNav',
  'footer.disclaimer': 'footer.disclaimer', 'footer.playHeading': 'footer.playHeading', 'footer.serverHeading': 'footer.serverHeading',
  'footer.communityHeading': 'footer.communityHeading', 'footer.linkSeats': 'footer.linkSeats', 'footer.linkHelp': 'footer.linkHelp',
  'footer.linkLotm': 'footer.linkLotm', 'footer.linkStaff': 'footer.linkStaff', 'footer.linkCompanion': 'footer.linkCompanion',
  'footer.legalLabel': 'footer.legalLabel', 'footer.changelog': 'newsPage.changelog', 'footer.terms': 'termsViewTitle',
  'footer.privacy': 'privacyViewTitle', 'services.discord': 'servicesDiscord', 'services.map': 'servicesMap',
  'services.discordDesc': 'servicesDiscordDesc', 'services.mapDesc': 'servicesMapDesc',
};
const j = JSON.parse(fs.readFileSync(M + 'en.json', 'utf8'));
const g = p => p.split('.').reduce((o, k) => o && o[k], j);
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
for (const [k, src] of Object.entries(map)) {
  const v = g(src);
  if (typeof v !== 'string') throw new Error(src);
  out[k] = v;
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
console.log(`wrote ${OUT}`);
