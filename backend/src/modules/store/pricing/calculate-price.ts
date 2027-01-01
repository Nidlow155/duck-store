import { Decimal } from 'decimal.js';
import type { Adjustment, PricingContext, PricingRule } from './pricing-rule.js';
import { bulkDiscount, countryCharge, packageAdjustment, shippingCharge } from './rules.js';

export interface PriceBreakdown {
  subtotal: number;
  adjustments: Adjustment[];
  total: number;
}

/** Order matters: percentages apply to the running total, in the order the specification lists them. */
const pricingRules: PricingRule[] = [
  bulkDiscount,
  packageAdjustment,
  countryCharge,
  shippingCharge,
];

export function calculatePrice(context: PricingContext): PriceBreakdown {
  const subtotal = new Decimal(context.unitPrice).times(context.quantity);
  const adjustments: Adjustment[] = [];
  let total = subtotal;

  for (const rule of pricingRules) {
    const added = rule(context, total);
    adjustments.push(...added);
    total = added.reduce((sum, { amount }) => sum.plus(amount), total);
  }

  return { subtotal: subtotal.toNumber(), adjustments, total: total.toNumber() };
}
