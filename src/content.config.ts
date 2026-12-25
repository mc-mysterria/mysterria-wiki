import { defineCollection } from 'astro:content';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { z } from 'astro/zod';

/*
 * The `i18n` collection carries UI strings that are not part of a page's
 * content: the header, the footer, the landing page and the search box.
 * Starlight ships the rest of its chrome ("On this page" and so on).
 *
 * Most keys are copied from the main site (mysteria-frontend src/locales/en.json:
 * navGame -> nav.guide and so on, see scripts/sync-main-site-strings.mjs) so the
 * two properties read as one product; `wiki.*` and `landing.*` are the wiki's own.
 */
const uiStrings = z
	.object({
		'nav.guide': z.string(),
		'nav.pathways': z.string(),
		'nav.store': z.string(),
		'nav.rules': z.string(),
		'nav.news': z.string(),
		'nav.wiki': z.string(),
		'header.navLabel': z.string(),
		'header.themeDark': z.string(),
		'header.themeLight': z.string(),
		'header.toggleNav': z.string(),
		'header.closeNav': z.string(),
		'footer.disclaimer': z.string(),
		'footer.playHeading': z.string(),
		'footer.serverHeading': z.string(),
		'footer.communityHeading': z.string(),
		'footer.linkSeats': z.string(),
		'footer.linkHelp': z.string(),
		'footer.linkLotm': z.string(),
		'footer.linkStaff': z.string(),
		'footer.linkCompanion': z.string(),
		'footer.legalLabel': z.string(),
		'footer.changelog': z.string(),
		'footer.terms': z.string(),
		'footer.privacy': z.string(),
		'services.discord': z.string(),
		'services.map': z.string(),
		'services.discordDesc': z.string(),
		'services.mapDesc': z.string(),
		'wiki.tagline': z.string(),
		'wiki.mainSite': z.string(),
		'wiki.search.placeholder': z.string(),
		'wiki.search.empty': z.string(),
		'wiki.search.smart': z.string(),
		'wiki.search.helped': z.string(),
		'wiki.search.yes': z.string(),
		'wiki.search.no': z.string(),
		'wiki.search.ask': z.string(),
		'wiki.search.thinking': z.string(),
		'wiki.search.caution': z.string(),
		'wiki.search.unavailable': z.string(),
		'wiki.search.popular': z.string(),
		'landing.popular': z.string(),
	})
	.partial();

export const collections = {
	docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
	i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema({ extend: uiStrings }) }),
};
