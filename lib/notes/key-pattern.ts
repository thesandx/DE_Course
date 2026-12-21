/**
 * The shape of a note key. It lives apart from `targets.ts` on purpose:
 * `schema.ts` reaches the browser through the highlighter, and `targets.ts`
 * imports every course catalogue. Importing the pattern from there shipped
 * the text of every course to each lesson page.
 */

/** A key is short, lower-case and colon-separated. Anything else is refused before a lookup. */
export const NOTE_KEY_PATTERN =
  /^(de|gcp|gcp-architect|k8s|spotlight|agents):(lesson|problem|track|station|lab|case)(:[a-z0-9-]{1,80}){1,2}$/;
