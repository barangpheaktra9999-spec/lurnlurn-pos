// Loyalty points. Earn: pointsPerDollar points for every $1 paid. Spend: every 100 points is worth
// pointsValueCents (default 100 = $1, i.e. about 1% back).
export const POINT_UNIT = 100

export function pointsEarned(totalCents, pointsPerDollar) {
  if (!(pointsPerDollar > 0) || totalCents <= 0) return 0
  return Math.floor((totalCents / 100) * pointsPerDollar)
}

// How many points (in whole units of 100) can be spent on a bill, and what they are worth.
export function maxRedeem(points, pointsValueCents, billCents) {
  if (!(pointsValueCents > 0) || points < POINT_UNIT || billCents <= 0) return { points: 0, cents: 0 }
  const units = Math.min(Math.floor(points / POINT_UNIT), Math.floor(billCents / pointsValueCents))
  return { points: units * POINT_UNIT, cents: units * pointsValueCents }
}
