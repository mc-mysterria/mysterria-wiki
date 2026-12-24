// @ts-check
import {defineConfig} from 'astro/config';
import {sidebar} from './src/lib/sidebar.mjs';
import {MOVED, OLD_PATHWAYS} from './src/lib/moved.mjs';
import {remarkLeadFigure} from './src/lib/remark-lead-figure.mjs';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import vue from '@astrojs/vue';

export default defineConfig({
    output: 'static',
    image: {
        service: {
            entrypoint: 'astro/assets/services/sharp',
            config: {
                limitInputPixels: false,
            },
        },
    },
    site: 'https://wiki.mysterria.net',
    // a page's opening <Figure> loads first instead of lazily (src/lib/remark-lead-figure.mjs)
    markdown: {
        remarkPlugins: [remarkLeadFigure],
    },
    // meta-refresh pages for hosts without redirect rules; the live site answers with real 301s (public/_redirects)
    redirects: {
        ...Object.fromEntries(Object.entries(MOVED).map(([from, to]) => [`/${from}`, to])),
        ...Object.fromEntries(OLD_PATHWAYS.map(name => [`/pathways/${name}`, `https://www.mysterria.net/en/pathways/${name}`])),
    },
    integrations: [
        // the main site's std components (src/components/std), rendered to HTML at build time: no client JS
        vue(),
        sitemap(),
        starlight({
            title: 'Mysterria Wiki',
            defaultLocale: 'root',
            // English only since Epoch III; the old languages' addresses redirect to the English pages (public/_redirects)
            locales: {
                root: {label: 'English', lang: 'en'},
            },
            /*
             * The main site's design system, then the wiki's mapping of Starlight onto it.
             * arcana.css and the two std sheets are copies (see their headers); wiki.css is ours.
             */
            customCss: [
                './src/styles/arcana.css',
                './src/components/std/std.css',
                './src/components/std/std-gas.css',
                './src/styles/wiki.css',
            ],
            // code blocks follow the main site's theme switch (<html data-theme="dark|parchment">)
            expressiveCode: {
                themes: ['github-dark', 'github-light'],
                // its CSS inline in the page, so code blocks are styled from the first paint
                emitExternalStylesheet: false,
                useStarlightDarkModeSwitch: false,
                themeCssSelector: (theme) => (theme.type === 'dark' ? '[data-theme="dark"]' : '[data-theme="parchment"]'),
                styleOverrides: {
                    borderRadius: '10px',
                    borderColor: 'var(--arc-line)',
                    codeFontFamily: "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
                    uiFontFamily: 'var(--arc-body)',
                    codeBackground: 'var(--arc-chip-bg)',
                    frames: {shadowColor: 'transparent'},
                },
            },
            description: 'Complete documentation for Mysterria Minecraft server inspired by Lord of the Mysteries',
            favicon: 'favicon.png',
            social: [
                {icon: 'discord', label: 'Discord', href: 'https://discord.gg/mysterria'}
            ],

            /*
             * The main site's chrome over Starlight's: its header, footer, theme switch,
             * the landing page, and the head's SEO additions. Starlight's
             * sidebar, table of contents and pagination stay its own (restyled in wiki.css; the two contents
             * are wrapped by TocGate.astro so the hidden one skips its script). Search is the wiki's own (Search.astro).
             */
            components: {
                Head: './src/components/starlight/Head.astro',
                ThemeProvider: './src/components/starlight/ThemeProvider.astro',
                PageFrame: './src/components/starlight/PageFrame.astro',
                Header: './src/components/starlight/Header.astro',
                ThemeSelect: './src/components/starlight/ThemeSelect.astro',
                MobileMenuFooter: './src/components/starlight/MobileMenuFooter.astro',
                Hero: './src/components/starlight/Hero.astro',
                Footer: './src/components/starlight/Footer.astro',
                Search: './src/components/starlight/Search.astro',
                TableOfContents: './src/components/starlight/TableOfContents.astro',
                MobileTableOfContents: './src/components/starlight/MobileTableOfContents.astro',
            },

            // the wiki has its own search (Search.astro)
            pagefind: false,
            sidebar,
        }),
    ],
});
