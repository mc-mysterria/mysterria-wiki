# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an Astro project using the Starlight documentation theme for the Mysterria Minecraft server documentation website. The site is built as a static site and served by a Cloudflare Worker (static assets, plus `/assistant/ask` for Smart search), in English only since Epoch III (owner, 2026-12-22). The nginx container on Coolify is the fallback.

## Development Commands

| Command | Description |
|---------|-------------|
| `npm install` | Install dependencies |
| `npm run dev` | Start development server at `localhost:4321` |
| `npm run build` | Build production site to `./dist/` |
| `npm run preview` | Preview build locally before deploying |
| `npm run astro ...` | Run Astro CLI commands |
| `npm run shots` | Redraw every menu, item and map picture from the resource pack and the live map (see Pictures) |

## Architecture

### Core Structure
- **Framework**: Astro 6 with Starlight 0.38 and `@astrojs/vue` (server-rendered only)
- **Content**: Markdown/MDX files in `src/content/docs/`
- **Deployment**: Cloudflare Worker `mysterria-wiki` (`wrangler.jsonc`); Coolify nginx container as fallback
- **Site URL**: https://wiki.mysterria.net

### Key Directories
- `src/content/docs/` - All pages, English only, in four folders (`general/`, `magic/`, `guides/`, `firearms/`)
- `src/content/i18n/en.json` - UI strings that are not page content (header, footer, landing)
- `src/assets/` - Images and media files organized by content category
- `src/components/` - Custom Astro components
- `src/styles/` - Custom CSS and theming
- `public/` - Files served as they are (favicon, og-image, robots.txt)

### Content Management
- **Content Config**: `src/content.config.ts` defines collection schemas
- **Sidebar Navigation**: an explicit list in `src/lib/sidebar.mjs` (see Development Notes)
- **Frontmatter**: Standard Starlight frontmatter for metadata and page configuration
- **Source of the text**: the Outline collection "Player Guide" (docs.mysterria.net, staff only). Correct a page there
  first, then make the same change here; the wording is the same in both
- **How pages are written** (owner, 2026-12-24; newer than the skill `player-guide`): connected paragraphs of two to five plain
  sentences, in the order a player meets things. No bullet or numbered lists, only `##` headings that say what the reader gets,
  no fixed page skeleton. Exact numbers go into a `<details>` under the paragraph they belong to. No idioms, jokes or clever
  endings, "50% more" instead of "half as much again", serious warnings first and in bold. Models: `guides/dungeons.mdx`,
  `magic/acting.mdx`, `firearms/index.mdx`
- **Pathways, boons and their abilities** are on the main site only (owner, 2026-12-24): link to `https://www.mysterria.net/en/pathways`
- **Not on the wiki on purpose**: the Factions plugin while its testzone hides it, how the Grand Altar and the Grand
  Sacrificial Altar are built, the exact Defense Score weights, coordinates of market doors, relic riddles and Vortex conditions
- **Old languages**: the seven translations were removed on 2026-12-24. Every old address (`/uk/...`, `/de/...`) redirects to
  the English page

### Pictures
- **No page shows pictures at the moment** (owner, 2026-12-24: the text first, pictures later). The specs and the drawn files
  stay for that. When they come back, give them all the width of the text
- Menu, item and tooltip pictures are **drawn from the resource pack, never screenshots**: each is an entry in
  `scripts/shots/*.yml` (named after its file under `src/assets/`), and `npm run shots` redraws them all. **After any change to
  pack art or a menu, pull `mysterria-resources`, run it, look at the changed PNGs in `git diff --stat`, commit.** One picture:
  `npm run shots -- <part of its name>`. A picture whose glyph or model is gone is reported as FAILED and kept
- A new one: copy an entry, give the glyph ids, the slots and the tooltip exactly as the Java class that fills the window does
  (the header of `scripts/shots/shot.py` explains the format), and show it with `<Figure gui .../>`
- Pictures of the world (`map:` entries) come from the public live map, map.mysterria.net

### Styling & Theming
- **Design system**: the main site's (mysteria-frontend). `src/styles/arcana.css` (tokens, the
  self-hosted Commissioner face and its metric-matched fallback, dark and parchment themes) and
  `src/components/std/std.css` + `std-gas.css` are copies, pruned of the rules for pieces the
  wiki never renders; sync them from the main site rather than editing them (each header says
  how). `src/styles/wiki.css` is the wiki's own mapping of Starlight onto those tokens
- **Theme**: `localStorage['myst-theme']` = `dark` | `parchment` on `<html data-theme>`, as on the
  main site (plus a `.mysterria.net` cookie so the choice can carry across once the main site reads it)
- **Accent**: Bone (`#e4dccb`), the main site's accent before a Pathway card is drawn

### Custom Components
- See `src/components/README.md` (also the MDX usage guide)
- **Std components**: `src/components/std/` (copied Vue components, rendered server-side, no client JS)
- **Starlight overrides**: `src/components/starlight/` (Head, ThemeProvider, PageFrame, Header,
  ThemeSelect, MobileMenuFooter, Hero, Footer, Search, and TableOfContents and
  MobileTableOfContents wrapped in TocGate), registered in `astro.config.mjs`.
  Search is the wiki's own, with no Pagefind: `src/pages/search/en.json.ts` indexes every section, `src/lib/search.ts` ranks them,
  `src/lib/pathways.ts` lists the main site's pathway pages, and `src/lib/search-words.ts` maps players' words to the wiki's.
  Add a line to that last one when a search misses.
  Smart search asks John Mysterria (`src/lib/ask-john.ts`) through `worker/index.ts`, which needs the secret `ASSISTANT_PROXY_KEY`.
  In January 2027 the two searches are compared (`src/lib/search-trial.ts`), and the winner
  becomes the default by itself on 1 February
- **Footer**: `src/components/SiteFooter.astro`, the main site's footer
- **MDX components**: `src/components/mdx/` (Card, CardGrid, Notice, SequenceTable, Figure)

### Configuration
- **Astro Config**: `astro.config.mjs` - Main configuration with Starlight setup
- **TypeScript**: Strict TypeScript configuration
- **Image Optimization**: Sharp service with unlimited input pixels
- **Sitemap**: Automatic sitemap generation

### Deployment
- **Every push to `main` goes live** within about two minutes (Cloudflare Workers Builds; the result is a check on the
  commit). Show unfinished work locally, and push only what may be public
- **Platform**: Cloudflare Worker `mysterria-wiki`, static assets plus `worker/index.ts` for `/assistant/ask`. By hand, `npm run deploy` builds and runs
  `wrangler deploy`, which also attaches the `wiki.mysterria.net/*` route (live since 2026-11-06)
- **Redirects and headers**: `public/_redirects` and `public/_headers`. The redirects in it, and `nginx.conf`'s,
  are written by `scripts/redirects.mjs` from `src/lib/moved.mjs`
- **Fallback**: the Docker image (`Dockerfile`, `nginx.conf`) still builds on Coolify behind the same DNS
  record. Rollback: Cloudflare dashboard, Workers & Pages, `mysterria-wiki`, Domains & Routes, delete the
  route (traffic returns to Coolify in seconds), then remove `routes` from `wrangler.jsonc`
- **Domain**: wiki.mysterria.net

## Content Guidelines

When working with content:
- Follow existing frontmatter patterns for consistency
- Images should be placed in appropriate `src/assets/` subdirectories
- Use MDX for pages that need the components in `src/components/mdx/`
- A new page goes in a folder (its URL), and must also be listed in `src/lib/sidebar.mjs` in the section where it belongs. Pages not listed there do not show in the sidebar, the landing page or the quick search
- Images: import a file from `src/assets/` with the `~/assets/...` alias and show it with `<Figure src={...} alt="..." caption="..."/>` from `~/components/mdx`. Plain Markdown images still work
- Asides: `:::note`, `:::tip`, `:::caution` and `:::danger` work as in any Starlight site. A warning about losing items, progress or Madness is caution or danger, never tip
- Links to other pages end with a slash and have no prefix (/general/start/)

## Development Notes

- The sidebar is an explicit list in `src/lib/sidebar.mjs` (small sections, each folded except the current one), shared with the search index in `src/pages/search/en.json.ts`. It is not generated from folders
- Each content folder has a hub at its folder URL (`magic/index.mdx` -> /magic/) that lists the folder's pages with `<SectionIndex/>`, read from the sidebar (`firearms/index.mdx` is the Firearms overview and lists its pages itself). Hubs other than Firearms are not in the sidebar. The breadcrumb JSON-LD in `Head.astro` follows the URL: wiki home > folder hub > page. A new folder needs its own hub
- Removing or renaming a page needs a redirect: add it to `src/lib/moved.mjs` and run `node scripts/redirects.mjs`, which writes `public/_redirects`, `nginx.conf`'s copy and the list `astro.config.mjs` uses
- Custom styling heavily customizes the default Starlight appearance
- The landing page is drawn by `src/components/starlight/Hero.astro` from the index pages' frontmatter
- All external links point to Mysterria ecosystem (mysterria.net, Discord, etc.)