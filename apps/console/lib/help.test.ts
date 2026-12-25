import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COMMON_QUESTIONS, HELP_TOPICS, helpTopic, sectionsOf } from './help';

const links = [
  ...HELP_TOPICS.flatMap((t) => [...t.body.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1] ?? '')),
  ...COMMON_QUESTIONS.map((q) => q.href),
];

/** A console screen, or a help topic (and its section, when the link names one). */
function leadsSomewhere(href: string) {
  const [path = '', section] = href.split('#');
  const topic = path.startsWith('/help/') ? helpTopic(path.slice('/help/'.length)) : undefined;
  if (topic) return !section || sectionsOf(topic).some((s) => s.id === section);
  return !section && existsSync(fileURLToPath(new URL(`../app${path}/page.tsx`, import.meta.url)));
}

describe('console help', () => {
  it('only links to screens and sections that exist', () => {
    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((href) => !leadsSomewhere(href))).toEqual([]);
  });

  it('gives every topic its own address', () => {
    expect(new Set(HELP_TOPICS.map((t) => t.slug)).size).toBe(HELP_TOPICS.length);
  });

  it('gives every section of a topic its own anchor', () => {
    for (const t of HELP_TOPICS) {
      const ids = sectionsOf(t).map((s) => s.id);
      expect(ids.length, t.slug).toBeGreaterThan(0);
      expect(new Set(ids).size, t.slug).toBe(ids.length);
    }
  });

  it('has no topic for an unknown address', () => {
    expect(helpTopic('nope')).toBeUndefined();
  });
});
