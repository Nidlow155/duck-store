import { Decimal } from 'decimal.js';
import type { PackageType, ShippingMode } from '../../../shared/enums.js';

export interface PricingContext {
  unitPrice: number;
  quantity: number;
  packageType: PackageType;
  country: string;
  /** The country's own rate. Undefined when it has none, so the default applies. */
  countryRate: number | undefined;
  shippingMode: ShippingMode;
}

/** One line of the price breakdown. Discounts have negative amounts. */
export interface Adjustment {
  type: 'discount' | 'charge';
  description: string;
  rate?: number;
  amount: number;
}

/** One link in the pricing chain. It sees the total so far and returns the lines it adds. */
export type PricingRule = (context: PricingContext, runningTotal: Decimal) => Adjustment[];

export function percentageOf(base: Decimal.Value, rate: number, description: string): Adjustment {
  return { ...flat(new Decimal(base).times(rate), description), rate };
}

/** Rounds to cents, so the lines always add up exactly to the total. */
export function flat(value: Decimal.Value, description: string): Adjustment {
  const amount = new Decimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
  return { type: amount < 0 ? 'discount' : 'charge', description, amount };
}
