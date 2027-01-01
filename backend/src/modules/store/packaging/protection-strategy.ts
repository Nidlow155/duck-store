import type { PackageType, Protection, ShippingMode } from '../../../shared/enums.js';

/** Strategy: each shipping mode decides how to protect a package. */
type ProtectionStrategy = (packageType: PackageType) => Protection[];

export const protectionStrategies: Record<ShippingMode, ProtectionStrategy> = {
  Air: (packageType) => (packageType === 'plastic' ? ['bubble_wrap'] : ['polystyrene_balls']),
  Land: () => ['polystyrene_balls'],
  Sea: () => ['moisture_absorbing_beads', 'bubble_wrap'],
};
