import { describe, expect, it } from 'vitest';
import { sortCards, toCard, type ProductCard, ageGroupFilter } from './catalogue.ts';

const row = (variants: { id: string; price_pesewas: number; stock_on_hand: number; stock_reserved?: number }[], specs: unknown = {}) => ({
  id: 'p1', slug: 'demo', name: 'Demo', specs, featured: false, created_at: '2026-11-01T00:00:00Z',
  product_variants: variants.map((v) => ({ compare_at_pesewas: null, stock_reserved: 0, ...v })),
  product_media: [],
});

describe('toCard', () => {
  it('adds the cheapest in-stock variant to the cart, not a cheaper sold-out one', () => {
    const card = toCard(row([
      { id: 'cheap-sold-out', price_pesewas: 100, stock_on_hand: 1, stock_reserved: 1 },
      { id: 'dear-in-stock', price_pesewas: 900, stock_on_hand: 2 },
    ]));
    expect(card.variantId).toBe('dear-in-stock');
    expect(card.pricePesewas).toBe(900);
  });

  it('falls back to the cheapest variant when everything is sold out', () => {
    const card = toCard(row([{ id: 'b', price_pesewas: 900, stock_on_hand: 0 }, { id: 'a', price_pesewas: 100, stock_on_hand: 0 }]));
    expect(card.variantId).toBe('a');
    expect(card.inStock).toBe(false);
  });

  it('reads seats, battery and the first feature from specs', () => {
    const card = toCard(row([{ id: 'a', price_pesewas: 1, stock_on_hand: 1 }], { seats: 2, battery: '12V 7Ah', features: ['Swing mode', 'LED lights'] }));
    expect(card).toMatchObject({ seats: 2, battery: '12V 7Ah', highlight: 'Swing mode' });
  });

  it('ignores malformed specs', () => {
    const card = toCard(row([{ id: 'a', price_pesewas: 1, stock_on_hand: 1 }], { seats: 'two', battery: 12, features: 'LED' }));
    expect(card).toMatchObject({ seats: null, battery: null, highlight: null });
  });
});

describe('sortCards', () => {
  const card = (id: string, pricePesewas: number, featured: boolean, createdAt: string) =>
    ({ id, pricePesewas, featured, createdAt }) as ProductCard;
  const cards = [card('a', 300, false, '2026-01-01'), card('b', 100, true, '2026-03-01'), card('c', 200, false, '2026-02-01')];

  it('price: cheapest first', () => expect(sortCards(cards, 'price').map((c) => c.id)).toEqual(['b', 'c', 'a']));
  it('newest: latest first', () => expect(sortCards(cards, 'newest').map((c) => c.id)).toEqual(['b', 'c', 'a']));
  it('popular: featured first, then the original order', () => expect(sortCards(cards, 'popular').map((c) => c.id)).toEqual(['b', 'a', 'c']));
  it('does not mutate the input', () => { sortCards(cards, 'price'); expect(cards.map((c) => c.id)).toEqual(['a', 'b', 'c']); });
});

describe('ageGroupFilter', () => {
  it('matches products whose age range overlaps the child\'s group (ages left blank count as open-ended)', () => {
    expect(ageGroupFilter(['3-5'])).toBe('and(or(age_min_months.lte.71,age_min_months.is.null),or(age_max_months.gte.36,age_max_months.is.null))');
  });
  it('ORs several groups together', () => {
    expect(ageGroupFilter(['1-2', '9+'])).toBe(
      'and(or(age_min_months.lte.35,age_min_months.is.null),or(age_max_months.gte.12,age_max_months.is.null)),and(or(age_min_months.lte.1200,age_min_months.is.null),or(age_max_months.gte.108,age_max_months.is.null))');
  });
  it('has no filter without groups', () => {
    expect(ageGroupFilter([])).toBeNull();
  });
});
