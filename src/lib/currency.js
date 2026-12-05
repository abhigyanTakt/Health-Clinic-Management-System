export function formatINR(amount, { decimals = false } = {}) {
  const numericAmount = Number(amount) || 0;
  return `₹${numericAmount.toLocaleString('en-IN', {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  })}`;
}
