import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import { trackerHeadEntries } from './src/analytics.mjs';
import { codeThemes } from './src/code-themes.mjs';
import { cspHashes } from './src/csp-hashes.mjs';
import { REPOSITORY, REPOSITORY_LABEL } from './src/links.mjs';
import { rehypeScrollableTables } from './src/rehype-scrollable-tables.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://nx-astro.geekveti.ca',
  output: 'static',
  outDir: '../../dist/apps/site',
  // The default drops the space of a line break beside an inline element.
  compressHTML: true,
  redirects: { '/docs': '/docs/guides/getting-started/' },
  markdown: {
    processor: unified({ rehypePlugins: [rehypeScrollableTables] }),
  },
  integrations: [
    starlight({
      title: 'nx-astro',
      description:
        'Documentation of nx-astro, the Nx plugin for Astro projects in a monorepo.',
      logo: {
        dark: './src/assets/mark-dark.svg',
        light: './src/assets/mark-light.svg',
        alt: '',
      },
      favicon: '/favicon.svg',
      head: trackerHeadEntries,
      social: [
        {
          icon: 'github',
          label: REPOSITORY_LABEL,
          href: REPOSITORY,
        },
      ],
      customCss: [
        './src/styles/fonts.css',
        './src/styles/tokens.css',
        './src/styles/docs.css',
      ],
      components: {
        Footer: './src/components/DocsFooter.astro',
        SocialIcons: './src/components/SocialIcons.astro',
      },
      expressiveCode: {
        themes: codeThemes,
        styleOverrides: {
          borderRadius: '0.75rem',
          borderColor: 'var(--gv-outline)',
          codeFontSize: '0.82rem',
          codeLineHeight: '1.7',
          textMarkers: {
            markBackground: 'rgba(183, 109, 255, 0.16)',
            markBorderColor: 'rgba(183, 109, 255, 0.6)',
          },
          frames: {
            frameBoxShadowCssValue: 'var(--gv-edge)',
            editorTabBarBackground: 'var(--gv-glass-subtle)',
            editorActiveTabBackground: 'var(--gv-glass-subtle)',
            editorActiveTabForeground: 'var(--gv-on-muted)',
            editorActiveTabIndicatorTopColor: 'transparent',
            editorTabBarBorderBottomColor: 'var(--gv-outline-faint)',
            terminalTitlebarBackground: 'var(--gv-glass-subtle)',
            terminalTitlebarForeground: 'var(--gv-on-muted)',
            terminalTitlebarBorderBottomColor: 'var(--gv-outline-faint)',
            terminalTitlebarDotsOpacity: '0',
          },
        },
      },
      sidebar: [
        {
          label: 'Guides',
          items: [{ autogenerate: { directory: 'docs/guides' } }],
        },
        {
          label: 'Reference',
          items: [
            {
              label: 'Generators',
              items: [
                { autogenerate: { directory: 'docs/reference/generators' } },
              ],
            },
            {
              label: 'Executors',
              items: [
                { autogenerate: { directory: 'docs/reference/executors' } },
              ],
            },
            'docs/reference/compatibility',
          ],
        },
        'docs/help',
      ],
    }),
    // After Starlight, so its pages are final when the hashes are taken.
    cspHashes(),
  ],
});
