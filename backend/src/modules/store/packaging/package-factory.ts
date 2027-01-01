import type { PackageType, Protection, ShippingMode, Size } from '../../../shared/enums.js';
import { protectionStrategies } from './protection-strategy.js';

export interface Package {
  type: PackageType;
  protections: Protection[];
}

// Record<Size, ...> makes the compiler flag any size without a package type.
const packageTypeBySize: Record<Size, PackageType> = {
  XLarge: 'wood',
  Large: 'wood',
  Medium: 'cardboard',
  Small: 'plastic',
  XSmall: 'plastic',
};

/** Factory: the one place that knows how to assemble a package. */
export function createPackage(size: Size, shippingMode: ShippingMode): Package {
  const type = packageTypeBySize[size];
  return { type, protections: protectionStrategies[shippingMode](type) };
}
