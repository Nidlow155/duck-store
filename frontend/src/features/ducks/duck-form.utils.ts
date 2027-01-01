import type { Duck, DuckChanges } from '../../api/ducks';

export const formatNumber = (value: number) => value.toLocaleString('en-US');

export const hasWholeCents = (price: number) => Number(price.toFixed(2)) === price;

/** Returns only what changed, so a price edit cannot undo stock sold in the meantime. */
export function getDuckChanges(
  duck: Duck,
  { price, quantity }: Pick<Duck, 'price' | 'quantity'>,
): DuckChanges {
  const changes: DuckChanges = {};
  if (price !== duck.price) changes.price = price;
  if (quantity !== duck.quantity) changes.quantity = quantity;
  return changes;
}

/** Adding a duck that already exists increases its quantity, so the message says which happened. */
export function describeAddedDuck(duck: Duck, addedQuantity: number, created: boolean): string {
  if (created) return `Duck ${duck.id} added`;
  return (
    `Added ${formatNumber(addedQuantity)} to existing duck ${duck.id}. ` +
    `Its quantity is now ${formatNumber(duck.quantity)}`
  );
}
