/**
 * Course worlds: each course has its own look, and the hub stays neutral.
 *
 * A world is `data-world` on <html>. The tokens in `styles/globals.css`
 * re-assign under `[data-world='<name>']`, for light and for dark, so no
 * component knows which world it is in. The world comes from the first part
 * of the path, so the server, the head script and the client agree.
 *
 * See ADR-0029 and design-language.md > Course worlds.
 */

/** The courses that have their own world. Every other path is the campus. */
export const WORLDS = ['de', 'gcp', 'gcp-architect', 'k8s', 'spotlight', 'agents'] as const;

export type World = (typeof WORLDS)[number];

/** What each world is, in one line, for the design page and the docs. */
export const WORLD_NAMES: Readonly<Record<World, string>> = {
  de: 'The pipeline: a dark terminal in phosphor green',
  gcp: 'Transit: black-and-white signage and a line map',
  'gcp-architect': 'The drawing office: blueprint blue, a grid and safety yellow',
  k8s: 'Harbour: navy water, signal orange and stencil type',
  spotlight: 'The stage: velvet, a gold spotlight and a serif face',
  agents: 'The brigade: butcher paper, herb green and a copper pan',
};

export function isWorld(value: string): value is World {
  return (WORLDS as readonly string[]).includes(value);
}

/** The world a path is in, or `null` for the campus: `/de/tracks` → `de`. */
export function worldForPath(pathname: string): World | null {
  const first = pathname.split('/')[1] ?? '';
  return isWorld(first) ? first : null;
}

/**
 * Sets the world on <html> before first paint. It mirrors `worldForPath`;
 * `lib/world.test.ts` runs it against the function for every world. The list
 * is a literal so no value is built into code.
 */
export const WORLD_INIT_SCRIPT =
  "(function(){var w=(location.pathname.split('/')[1]||'');" +
  "if(['de','gcp','gcp-architect','k8s','spotlight','agents'].indexOf(w)>=0)document.documentElement.setAttribute('data-world',w);" +
  "else document.documentElement.removeAttribute('data-world');})();";
