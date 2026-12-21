import '@/styles/globals.css';

import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';

import { Footer } from '@/components/layout/Footer';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { TabBar } from '@/components/layout/TabBar';
import { WorldSync } from '@/components/layout/WorldSync';
import { env } from '@/lib/env';
import { THEME_COLORS, THEME_INIT_SCRIPT } from '@/lib/theme';
import { WORLD_INIT_SCRIPT } from '@/lib/world';

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: {
    default: env.appName,
    template: `%s | ${env.appName}`,
  },
  description:
    'Senior data engineer interview prep: lessons, problems and loop guides for nine companies.',
  applicationName: env.appName,
  // iOS reads these, not the manifest, when the user adds the app to the home
  // screen. The manifest in app/manifest.ts serves every other browser.
  appleWebApp: { capable: true, title: env.appName, statusBarStyle: 'default' },
  robots: {
    // Deployed previews should not be indexed. Flip this on for the real site.
    index: env.isProduction,
    follow: env.isProduction,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Lets the page draw under a phone's notch and home indicator, so TabBar can
  // pad itself with env(safe-area-inset-bottom) like a native nav bar.
  viewportFit: 'cover',
  // Matches --color-paper for the device's mode. The head script corrects it
  // when the learner picked a mode by hand. See lib/theme.ts.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: THEME_COLORS.light },
    { media: '(prefers-color-scheme: dark)', color: THEME_COLORS.dark },
  ],
};

/**
 * The shared typefaces, self-hosted from public/fonts (Latin subsets, each
 * weight loaded only when a page uses it). Inter sets the text and JetBrains
 * Mono the code in every world; Inter Tight sets the campus headings.
 * Self-hosting means the build never calls Google Fonts, so the Docker build
 * works offline. All are under the SIL Open Font License. See
 * design-language.md, "Type".
 */
const inter = localFont({
  src: [
    { path: '../public/fonts/inter-400.woff2', weight: '400' },
    { path: '../public/fonts/inter-500.woff2', weight: '500' },
    { path: '../public/fonts/inter-600.woff2', weight: '600' },
  ],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = localFont({
  src: [
    { path: '../public/fonts/jetbrains-mono-400.woff2', weight: '400' },
    { path: '../public/fonts/jetbrains-mono-500.woff2', weight: '500' },
  ],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

/**
 * The course worlds' faces (ADR-0029). Each world sets its headings in its own
 * face: Inter Tight for the campus and the DE pipeline, Archivo for the GCP
 * transit signs, Big Shoulders for the Kubernetes harbour (the stencil cut for
 * posters), DM Serif Display for the Spotlight stage, IBM Plex Sans Condensed
 * for the Cloud Architect drawing office, Bricolage Grotesque for the AI agents
 * kitchen. Inter Tight preloads,
 * because the campus uses it. The others have `preload: false`, so a page
 * downloads only the faces its world uses. All are under the SIL Open Font
 * License, self-hosted like the faces above.
 */
const interTight = localFont({
  src: [{ path: '../public/fonts/inter-tight-var.woff2', weight: '500 800' }],
  variable: '--font-inter-tight',
  display: 'swap',
});

const archivo = localFont({
  src: [{ path: '../public/fonts/archivo-var.woff2', weight: '500 800' }],
  variable: '--font-archivo',
  display: 'swap',
  preload: false,
});

const bigShoulders = localFont({
  src: [{ path: '../public/fonts/big-shoulders-display-700.woff2', weight: '700' }],
  variable: '--font-big-shoulders',
  display: 'swap',
  preload: false,
});

const bigShouldersStencil = localFont({
  src: [{ path: '../public/fonts/big-shoulders-stencil-800.woff2', weight: '800' }],
  variable: '--font-big-shoulders-stencil',
  display: 'swap',
  preload: false,
});

const dmSerifDisplay = localFont({
  src: [
    { path: '../public/fonts/dm-serif-display-400.woff2', weight: '400', style: 'normal' },
    { path: '../public/fonts/dm-serif-display-400-italic.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--font-dm-serif-display',
  display: 'swap',
  preload: false,
});

const plexCondensed = localFont({
  src: [
    { path: '../public/fonts/ibm-plex-sans-condensed-600.woff2', weight: '600' },
    { path: '../public/fonts/ibm-plex-sans-condensed-700.woff2', weight: '700' },
  ],
  variable: '--font-plex-condensed',
  display: 'swap',
  preload: false,
});

const bricolage = localFont({
  src: [{ path: '../public/fonts/bricolage-grotesque-var.woff2', weight: '500 800' }],
  variable: '--font-bricolage',
  display: 'swap',
  preload: false,
});

/**
 * The product theme. 'playroom' is the default token set; 'calm' and 'night'
 * re-assign tokens in styles/globals.css. Set once per product, here only.
 */
const THEME: 'playroom' | 'calm' | 'night' = 'playroom';

/**
 * Root layout — a Server Component, and it must stay one.
 *
 * Adding `'use client'` here would turn the entire application into a client
 * bundle. Providers that need client state belong in their own
 * `'use client'` component rendered from here as a child.
 *
 * It holds the two postures of the shell. A phone gets an app: the `TabBar`
 * at the bottom. From `md` up the same destinations move to the `SiteHeader`
 * at the top, and the page reads as a website. Both are CSS breakpoints, so
 * the server sends one HTML for every screen and nothing guesses the device.
 * See design-language.md > Responsive: an app on a phone, a website on a desktop.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme={THEME}
      className={[
        inter.variable,
        jetbrainsMono.variable,
        interTight.variable,
        archivo.variable,
        bigShoulders.variable,
        bigShouldersStencil.variable,
        dmSerifDisplay.variable,
        plexCondensed.variable,
        bricolage.variable,
      ].join(' ')}
      // The head script sets data-mode before React hydrates, so the server's
      // <html> attributes differ from the browser's on purpose.
      suppressHydrationWarning
    >
      <head>
        {/*
          Light or dark, before the first paint: the stored choice, else the
          device setting. Inline and blocking on purpose, because a deferred
          script would paint the light page first and then flash. It reads
          localStorage only. See lib/theme.ts.
        */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* The course world, from the path, before the first paint. See lib/world.ts. */}
        <script dangerouslySetInnerHTML={{ __html: WORLD_INIT_SCRIPT }} />
      </head>
      {/*
        pb-28 keeps the last line of every page clear of the floating TabBar,
        on a phone only: from md up the TabBar hides. The flex column lets a
        short page push the footer to the bottom of the screen. SiteHeader and
        TabBar are client components rendered from this Server Component, so
        the layout itself stays server-only.
      */}
      <body className="flex min-h-dvh flex-col pb-28 antialiased md:pb-0">
        <SiteHeader appName={env.appName} />
        {children}
        {/* Hidden while a signed-in page renders AppShell, which has its own footer. */}
        <div data-site-chrome className="contents">
          <Footer
            owner={env.appName}
            links={[
              { href: '/de/companies/uber', label: 'Uber loop guide' },
              { href: '/de/companies/google', label: 'Google loop guide' },
              { href: '/design', label: 'Design system' },
            ]}
          />
        </div>
        <TabBar />
        <WorldSync />
      </body>
    </html>
  );
}
