import { describe, expect, it } from 'vitest';
import { calculatePrice } from './calculate-price.js';
import type { PricingContext } from './pricing-rule.js';

const price = (overrides: Partial<PricingContext> = {}) =>
  calculatePrice({
    unitPrice: 10,
    quantity: 10,
    packageType: 'wood',
    country: 'USA',
    countryRate: 0.18,
    shippingMode: 'Sea',
    ...overrides,
  });

const amounts = (overrides: Partial<PricingContext>) =>
  price(overrides).adjustments.map(({ amount }) => amount);

describe('calculatePrice', () => {
  it('applies each percentage to the running total and itemizes every step', () => {
    expect(price({ unitPrice: 20, quantity: 200, shippingMode: 'Land' })).toEqual({
      subtotal: 4000,
      adjustments: [
        { type: 'discount', description: 'Bulk order (over 100 units)', rate: -0.2, amount: -800 },
        { type: 'charge', description: 'Wood package', rate: 0.05, amount: 160 },
        { type: 'charge', description: 'Destination: USA', rate: 0.18, amount: 604.8 },
        { type: 'charge', description: 'Land shipping ($10 per unit)', amount: 2000 },
      ],
      total: 5964.8,
    });
  });

  it('gives the bulk discount above 100 units, not at 100', () => {
    // Subtotal 1000: +50 wood, +189 USA, +400 sea
    expect(amounts({ quantity: 100 })).toEqual([50, 189, 400]);
    // Subtotal 1010: -202 bulk, +40.40 wood, +152.71 USA, +400 sea
    expect(amounts({ quantity: 101 })).toEqual([-202, 40.4, 152.71, 400]);
  });

  it.each([
    ['wood', 5],
    ['plastic', 10],
    ['cardboard', -1],
  ] as const)('adjusts a $100 order in a %s package by $%d', (packageType, expected) => {
    expect(amounts({ packageType })[0]).toBe(expected);
  });

  it("uses the country's own rate, or 15% when it has none", () => {
    expect(price({ countryRate: 0.13 }).adjustments[1]).toMatchObject({ rate: 0.13 });
    expect(price({ countryRate: undefined }).adjustments[1]).toMatchObject({ rate: 0.15 });
  });

  it('charges shipping per mode', () => {
    expect(amounts({ shippingMode: 'Sea' }).at(-1)).toBe(400);
    expect(amounts({ shippingMode: 'Land' }).at(-1)).toBe(100);
    expect(amounts({ shippingMode: 'Air' }).at(-1)).toBe(300);
  });

  it('discounts air shipping above 1,000 units, not at 1,000', () => {
    expect(amounts({ shippingMode: 'Air', quantity: 1000 }).at(-1)).toBe(30_000);
    expect(amounts({ shippingMode: 'Air', quantity: 1001 }).slice(-2)).toEqual([30_030, -4504.5]);
  });

  it('rounds each line to cents', () => {
    // 0.33 + 0.02 (0.0165) + 0.06 (0.063) + 400
    expect(price({ unitPrice: 0.11, quantity: 3 }).total).toBe(400.41);
  });
});
