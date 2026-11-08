import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { colors } from './index.ts';

const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8');
const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

describe('theme.css', () => {
  it.each(Object.entries(colors))('defines %s with the same value as index.ts', (name, value) => {
    expect(css).toContain(`--color-${kebab(name)}: ${value};`);
  });
});
