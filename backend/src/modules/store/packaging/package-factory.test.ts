import { expect, it } from 'vitest';
import { createPackage } from './package-factory.js';

const seaProtections = ['moisture_absorbing_beads', 'bubble_wrap'];

it.each([
  ['XLarge', 'Air', 'wood', ['polystyrene_balls']],
  ['Large', 'Air', 'wood', ['polystyrene_balls']],
  ['Medium', 'Air', 'cardboard', ['polystyrene_balls']],
  ['Small', 'Air', 'plastic', ['bubble_wrap']],
  ['XSmall', 'Air', 'plastic', ['bubble_wrap']],
  ['XLarge', 'Land', 'wood', ['polystyrene_balls']],
  ['Large', 'Land', 'wood', ['polystyrene_balls']],
  ['Medium', 'Land', 'cardboard', ['polystyrene_balls']],
  ['Small', 'Land', 'plastic', ['polystyrene_balls']],
  ['XSmall', 'Land', 'plastic', ['polystyrene_balls']],
  ['XLarge', 'Sea', 'wood', seaProtections],
  ['Large', 'Sea', 'wood', seaProtections],
  ['Medium', 'Sea', 'cardboard', seaProtections],
  ['Small', 'Sea', 'plastic', seaProtections],
  ['XSmall', 'Sea', 'plastic', seaProtections],
] as const)('packs %s ducks shipped by %s in %s with %j', (size, mode, type, protections) => {
  expect(createPackage(size, mode)).toEqual({ type, protections });
});
