import { describe, expect, it } from 'vitest';
import type { Duck } from '../../api/ducks';
import { describeAddedDuck, getDuckChanges, hasWholeCents } from './duck-form.utils';

const duck: Duck = { id: 1, color: 'Red', size: 'Large', price: 20, quantity: 1850 };

describe('getDuckChanges', () => {
  it.each([
    [{ price: 20, quantity: 1850 }, {}],
    [{ price: 21, quantity: 1850 }, { price: 21 }],
    [{ price: 20, quantity: 0 }, { quantity: 0 }],
    [{ price: 21, quantity: 5 }, { price: 21, quantity: 5 }],
  ])('turns %j into %j', (values, changes) => {
    expect(getDuckChanges(duck, values)).toEqual(changes);
  });
});

it.each([
  [20, true],
  [0.1, true],
  [19.99, true],
  [1.999, false],
  [0.001, false],
])('checks whether %d has whole cents', (price, expected) => {
  expect(hasWholeCents(price)).toBe(expected);
});

describe('describeAddedDuck', () => {
  it('describes a new duck', () => {
    expect(describeAddedDuck(duck, 1850, true)).toBe('Duck 1 added');
  });

  it('describes stock added to an existing duck', () => {
    expect(describeAddedDuck(duck, 50, false)).toBe(
      'Added 50 to existing duck 1. Its quantity is now 1,850',
    );
  });
});
