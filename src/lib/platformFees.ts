/**
 * Platform fee tiers based on ticket price
 * ₹0 - ₹150      → ₹5
 * ₹151 - ₹350    → ₹12
 * ₹351 - ₹750    → ₹20
 * ₹751+          → ₹25
 */

export function calculatePlatformFee(ticketPrice: number): number {
  if (ticketPrice <= 0) return 0;
  if (ticketPrice <= 150) return 5;
  if (ticketPrice <= 350) return 12;
  if (ticketPrice <= 750) return 20;
  return 25;
}

export function calculateTotalAmount(ticketPrice: number): number {
  return ticketPrice + calculatePlatformFee(ticketPrice);
}
