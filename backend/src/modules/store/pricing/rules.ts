import type { PackageType, ShippingMode } from '../../../shared/enums.js';
import { flat, percentageOf, type Adjustment, type PricingRule } from './pricing-rule.js';

const BULK_THRESHOLD = 100;
const AIR_DISCOUNT_THRESHOLD = 1_000;

export const bulkDiscount: PricingRule = ({ quantity }, total) =>
  quantity > BULK_THRESHOLD
    ? [percentageOf(total, -0.2, `Bulk order (over ${BULK_THRESHOLD} units)`)]
    : [];

const packageRates: Record<PackageType, { rate: number; description: string }> = {
  wood: { rate: 0.05, description: 'Wood package' },
  plastic: { rate: 0.1, description: 'Plastic package' },
  cardboard: { rate: -0.01, description: 'Cardboard package' },
};

export const packageAdjustment: PricingRule = ({ packageType }, total) => {
  const { rate, description } = packageRates[packageType];
  return [percentageOf(total, rate, description)];
};

const DEFAULT_COUNTRY_RATE = 0.15;

export const countryCharge: PricingRule = ({ country, countryRate }, total) => [
  percentageOf(total, countryRate ?? DEFAULT_COUNTRY_RATE, `Destination: ${country}`),
];

const shippingCosts: Record<ShippingMode, (quantity: number) => Adjustment[]> = {
  Sea: () => [flat(400, 'Sea shipping')],
  Land: (quantity) => [flat(quantity * 10, 'Land shipping ($10 per unit)')],
  Air: (quantity) => {
    const shipping = flat(quantity * 30, 'Air shipping ($30 per unit)');
    if (quantity <= AIR_DISCOUNT_THRESHOLD) return [shipping];
    return [
      shipping,
      percentageOf(shipping.amount, -0.15, 'Air shipping discount (over 1,000 units)'),
    ];
  },
};

export const shippingCharge: PricingRule = ({ shippingMode, quantity }) =>
  shippingCosts[shippingMode](quantity);
