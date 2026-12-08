/** Calories for display: rounded, with a thousands separator (2600 -> "2,600"). */
export function formatKcal(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}
