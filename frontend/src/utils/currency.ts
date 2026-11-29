/**
 * Formats a monetary amount in Tunisian Dinar (DT) with 3 decimal places.
 */
export function formatCurrency(amount: number | null | undefined): string {
  const safe =
    typeof amount === 'number' && Number.isFinite(amount) ? amount : 0;
  return `${safe.toFixed(3)} DT`;
}
