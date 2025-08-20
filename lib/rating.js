export function scoreMod(score) {
  if (score >= 9800000) return 1 + (score - 9800000) / 200000
  return (score - 9500000) / 300000
}
export function playRating(cc, score) {
  return Math.max(cc + scoreMod(score), 0)
}
export function requiredScoreToBeatPTT(cc, ptt) {
  const need = ptt - cc
  if (need <= 0) return 9500000
  if (need < 1)  return Math.round(9500000 + 300000 * need)
  if (need <= 2) return Math.round(9800000 + 200000 * (need - 1))
  return Infinity
}
