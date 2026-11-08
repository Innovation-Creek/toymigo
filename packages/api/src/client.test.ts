import { describe, expect, it } from 'vitest';
import { maybe, must, ok } from './client.ts';

describe('result helpers', () => {
  it('ok accepts a write that returns no rows', () => {
    expect(() => ok({ data: null, error: null })).not.toThrow();
  });
  it('ok throws the PostgREST error', () => {
    expect(() => ok({ data: null, error: { message: 'permission denied' } })).toThrow('permission denied');
  });
  it('must still requires data for reads', () => {
    expect(() => must({ data: null, error: null })).toThrow('Expected data, got none');
  });
  it('maybe returns null for not found', () => {
    expect(maybe({ data: null, error: null })).toBeNull();
  });
});
