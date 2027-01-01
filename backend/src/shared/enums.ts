export const COLORS = ['Red', 'Green', 'Yellow', 'Black'] as const;
export const SIZES = ['XLarge', 'Large', 'Medium', 'Small', 'XSmall'] as const;
export const SHIPPING_MODES = ['Land', 'Air', 'Sea'] as const;
export const PACKAGE_TYPES = ['wood', 'cardboard', 'plastic'] as const;
export const ROLES = ['admin', 'staff'] as const;
export const PROTECTIONS = ['polystyrene_balls', 'bubble_wrap', 'moisture_absorbing_beads'] as const;

export type Color = (typeof COLORS)[number];
export type Size = (typeof SIZES)[number];
export type ShippingMode = (typeof SHIPPING_MODES)[number];
export type PackageType = (typeof PACKAGE_TYPES)[number];
export type Role = (typeof ROLES)[number];
export type Protection = (typeof PROTECTIONS)[number];
